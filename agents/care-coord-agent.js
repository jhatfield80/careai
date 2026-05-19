#!/usr/bin/env node
// AllianceWCS Care Coordination Agent - Manages post-appointment care coordination
require('/home/devadmin/alliancewcs/api/node_modules/dotenv').config({ path: '/home/devadmin/alliancewcs/.env' });

const { Pool } = require('/home/devadmin/alliancewcs/api/node_modules/pg');
const { handleException, escalate, logAudit: ehLogAudit, setupGracefulShutdown } = require('./lib/exception-handler');

const AGENT_NAME = 'care-coord-agent';
let dbFailCount = 0;
let intervalHandle = null;

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD,
  database: 'alliancewcs'
});

// Monday.com API configuration
const MONDAY_TOKEN = process.env.MONDAY_TOKEN || 'DEMO_TOKEN_REMOVED';
const MONDAY_API_URL = 'https://api.monday.com/v2';

// Monday.com Board IDs (from monday-agent.js)
const BOARD_IDS = {
  CASE_MANAGEMENT: '18409346842',
  PATIENTS: '18399163980',
  WOUND_TRACKING: '18399163983'
};

async function mondayApiCall(query, variables = {}) {
  try {
    const response = await fetch(MONDAY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': MONDAY_TOKEN
      },
      body: JSON.stringify({ query, variables })
    });
    
    const data = await response.json();
    if (data.errors) {
      console.error('Monday.com API errors:', data.errors);
      throw new Error(`Monday API error: ${data.errors[0].message}`);
    }
    
    return data.data;
  } catch (error) {
    console.error('Monday.com API call failed:', error.message);
    throw error;
  }
}

async function logAudit(action, entityType, entityId, details) {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [0, action, entityType, entityId, details]
    );
  } catch (error) {
    console.error('Failed to log audit:', error.message);
  }
}

async function processCareCoordination() {
  console.log('Care Coordination Agent running:', new Date().toISOString());
  
  try {
    await processCompletedAppointments();
    await processOrderDetection();
    await coordinateMultipleWounds();
    
  } catch (error) {
    console.error('Care coordination process failed:', error.message);
    await logAudit('care_coord_process_error', 'system', null, { error: error.message });
  }
}

async function processCompletedAppointments() {
  try {
    // Find referrals that are 'SCHEDULED' with appointments that should be completed
    const query = `
      SELECT r.id as referral_id, r.patient_id, r.status,
             a.id as appointment_id, a.scheduled_at, a.status as appointment_status,
             p.first_name, p.last_name
      FROM referrals r
      JOIN appointments a ON r.id = a.referral_id
      JOIN patients p ON r.patient_id = p.id
      WHERE r.status = 'SCHEDULED'
      AND a.scheduled_at < NOW() - INTERVAL '2 hours'
      ORDER BY a.scheduled_at ASC
    `;
    
    const result = await pool.query(query);
    console.log(`Found ${result.rows.length} appointments past scheduled time`);
    
    for (const appointment of result.rows) {
      await checkAppointmentCompletion(appointment);
    }
    
  } catch (error) {
    console.error('Failed to process completed appointments:', error.message);
  }
}

async function checkAppointmentCompletion(appointment) {
  try {
    console.log(`Checking completion status for appointment ${appointment.appointment_id}`);
    
    if (appointment.appointment_status === 'completed') {
      // Update referral status to APPOINTMENT_COMPLETED
      await pool.query(
        `UPDATE referrals SET status = 'APPOINTMENT_COMPLETED', updated_at = NOW() WHERE id = $1`,
        [appointment.referral_id]
      );
      
      console.log(`Updated referral ${appointment.referral_id} to APPOINTMENT_COMPLETED`);
      
      // Push status update to Monday.com
      await updateMondayStatus(appointment, 'APPOINTMENT_COMPLETED');
      
      // Check for orders
      await checkForOrders(appointment);
      
      await logAudit('appointment_marked_completed', 'referral', appointment.referral_id, {
        patient_name: `${appointment.first_name} ${appointment.last_name}`,
        appointment_id: appointment.appointment_id,
        scheduled_at: appointment.scheduled_at
      });
      
    } else if (appointment.appointment_status === 'scheduled') {
      // Appointment is past due but not marked completed - check if it was a no-show
      const hoursOverdue = (Date.now() - new Date(appointment.scheduled_at).getTime()) / (1000 * 60 * 60);
      
      if (hoursOverdue > 4) {
        // Mark as potential no-show after 4 hours
        await pool.query(
          `UPDATE appointments SET status = 'no_show', updated_at = NOW() WHERE id = $1`,
          [appointment.appointment_id]
        );
        
        console.log(`Marked appointment ${appointment.appointment_id} as no-show (${hoursOverdue.toFixed(1)} hours overdue)`);
        
        await logAudit('appointment_marked_no_show', 'appointment', appointment.appointment_id, {
          patient_name: `${appointment.first_name} ${appointment.last_name}`,
          hours_overdue: hoursOverdue.toFixed(1)
        });
      }
    }
    
  } catch (error) {
    console.error(`Failed to check completion for appointment ${appointment.appointment_id}:`, error.message);
  }
}

async function checkForOrders(appointment) {
  try {
    // Check if there are orders for this referral
    const ordersQuery = `
      SELECT id, order_type, status FROM orders 
      WHERE referral_id = $1 OR appointment_id = $2
    `;
    
    const ordersResult = await pool.query(ordersQuery, [appointment.referral_id, appointment.appointment_id]);
    
    if (ordersResult.rows.length > 0) {
      console.log(`Found ${ordersResult.rows.length} orders for referral ${appointment.referral_id}`);
      
      // Update referral status to ORDERS_DETECTED
      await pool.query(
        `UPDATE referrals SET status = 'ORDERS_DETECTED', updated_at = NOW() WHERE id = $1`,
        [appointment.referral_id]
      );
      
      // Create case management items for each order
      for (const order of ordersResult.rows) {
        await createCaseManagementItem(appointment, order);
      }
      
      await logAudit('orders_detected', 'referral', appointment.referral_id, {
        patient_name: `${appointment.first_name} ${appointment.last_name}`,
        order_count: ordersResult.rows.length,
        order_types: ordersResult.rows.map(o => o.order_type)
      });
    }
    
  } catch (error) {
    console.error(`Failed to check for orders for referral ${appointment.referral_id}:`, error.message);
  }
}

async function createCaseManagementItem(appointment, order) {
  try {
    console.log(`Creating case management item for order ${order.id}`);
    
    // Create item in Monday.com Case Management board
    const mutation = `
      mutation CreateCaseItem($boardId: ID!, $itemName: String!, $columnValues: JSON!) {
        create_item(board_id: $boardId, item_name: $itemName, column_values: $columnValues) {
          id
          name
        }
      }
    `;
    
    const itemName = `${appointment.first_name} ${appointment.last_name} - ${order.order_type}`;
    const columnValues = JSON.stringify({
      text: `Patient: ${appointment.first_name} ${appointment.last_name}`,
      text_1: order.order_type,
      status: { label: order.status },
      date: new Date().toISOString().split('T')[0]
    });
    
    const result = await mondayApiCall(mutation, {
      boardId: BOARD_IDS.CASE_MANAGEMENT,
      itemName: itemName,
      columnValues: columnValues
    });
    
    if (result.create_item) {
      // Update order with Monday item ID
      await pool.query(
        `UPDATE orders SET monday_case_id = $1, updated_at = NOW() WHERE id = $2`,
        [result.create_item.id, order.id]
      );
      
      console.log(`Created Monday case management item ${result.create_item.id} for order ${order.id}`);
    }
    
  } catch (error) {
    console.error(`Failed to create case management item for order ${order.id}:`, error.message);
  }
}

async function coordinateMultipleWounds() {
  try {
    // Find patients with multiple wounds and ensure coordinated care
    const multipleWoundsQuery = `
      SELECT p.id as patient_id, p.first_name, p.last_name,
             COUNT(w.id) as wound_count,
             STRING_AGG(w.wound_type, ', ') as wound_types,
             STRING_AGG(w.status, ', ') as wound_statuses
      FROM patients p
      JOIN wounds w ON p.id = w.patient_id
      WHERE w.status IN ('Active', 'Stalled')
      GROUP BY p.id, p.first_name, p.last_name
      HAVING COUNT(w.id) > 1
      ORDER BY COUNT(w.id) DESC
    `;
    
    const result = await pool.query(multipleWoundsQuery);
    console.log(`Found ${result.rows.length} patients with multiple wounds needing coordination`);
    
    for (const patient of result.rows) {
      await ensureWoundTracking(patient);
    }
    
  } catch (error) {
    console.error('Failed to coordinate multiple wounds:', error.message);
  }
}

async function ensureWoundTracking(patient) {
  try {
    console.log(`Ensuring wound tracking for patient ${patient.patient_id} with ${patient.wound_count} wounds`);
    
    // Check if all wounds have active tracking (wound_metrics entries)
    const trackingQuery = `
      SELECT w.id, w.wound_type, w.status,
             wm.id as has_metrics
      FROM wounds w
      LEFT JOIN wound_metrics wm ON w.id = wm.wound_id AND wm.metric_date >= CURRENT_DATE - INTERVAL '7 days'
      WHERE w.patient_id = $1 AND w.status IN ('Active', 'Stalled')
    `;
    
    const trackingResult = await pool.query(trackingQuery, [patient.patient_id]);
    
    for (const wound of trackingResult.rows) {
      if (!wound.has_metrics) {
        console.log(`Creating tracking entry for wound ${wound.id}`);
        
        // Create wound metrics entry if missing
        await pool.query(
          `INSERT INTO wound_metrics (wound_id, metric_date, created_at)
           VALUES ($1, CURRENT_DATE, NOW())
           ON CONFLICT (wound_id, metric_date) DO NOTHING`,
          [wound.id]
        );
      }
    }
    
    await logAudit('wound_coordination_checked', 'patient', patient.patient_id, {
      patient_name: `${patient.first_name} ${patient.last_name}`,
      wound_count: patient.wound_count,
      wound_types: patient.wound_types,
      wound_statuses: patient.wound_statuses
    });
    
  } catch (error) {
    console.error(`Failed to ensure wound tracking for patient ${patient.patient_id}:`, error.message);
  }
}

async function updateMondayStatus(appointment, newStatus) {
  try {
    console.log(`Updating Monday.com status for appointment ${appointment.appointment_id}`);
    
    // Find related Monday.com items for this patient
    const query = `
      mutation UpdateItemStatus($boardId: ID!, $itemId: ID!, $columnId: String!, $value: JSON!) {
        change_column_value(board_id: $boardId, item_id: $itemId, column_id: $columnId, value: $value) {
          id
        }
      }
    `;
    
    // This would need the actual Monday item ID - for now, log the attempt
    await logAudit('monday_status_update_attempted', 'appointment', appointment.appointment_id, {
      patient_name: `${appointment.first_name} ${appointment.last_name}`,
      new_status: newStatus,
      note: 'Monday.com update attempted - requires item ID mapping'
    });
    
  } catch (error) {
    console.error(`Failed to update Monday.com status for appointment ${appointment.appointment_id}:`, error.message);
  }
}

// Run every 10 minutes with health check
setupGracefulShutdown(AGENT_NAME, () => { if (intervalHandle) clearInterval(intervalHandle); });

async function safeProcess() {
  try {
    await pool.query('SELECT 1');
    dbFailCount = 0;
    await processCareCoordination();
  } catch (e) {
    if (e.message && (e.message.includes('connect') || e.message.includes('ECONNREFUSED'))) {
      dbFailCount++;
      if (dbFailCount >= 3) { await handleException(AGENT_NAME, e, { severity: 'critical' }); if (intervalHandle) clearInterval(intervalHandle); return; }
    }
    await handleException(AGENT_NAME, e, { severity: 'medium' });
  }
}

ehLogAudit(AGENT_NAME, 'startup', 'system', null, { message: 'Care Coordination Agent started' });
safeProcess();
intervalHandle = setInterval(safeProcess, 10 * 60 * 1000);
console.log(`[${AGENT_NAME}] Started - running every 10 minutes`);