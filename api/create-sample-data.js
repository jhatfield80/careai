require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'alliancewcs',
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD.toString()
});

async function createSampleData() {
  try {
    console.log('Creating sample data for AllianceWCS...');

    // Create sample providers
    const providerData = [
      {
        name: 'Dr. Sarah Johnson',
        email: 'sarah.johnson@alliancewcs.com',
        phone: '555-0101',
        specialty: 'Family Medicine',
        license_number: 'FM12345',
        schedule_template: {
          monday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
          tuesday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
          wednesday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
          thursday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
          friday: { available: true, start_time: '09:00', end_time: '15:00', lunch_start: '12:00', lunch_end: '13:00' },
          saturday: { available: false },
          sunday: { available: false }
        }
      },
      {
        name: 'Dr. Michael Chen',
        email: 'michael.chen@alliancewcs.com',
        phone: '555-0102',
        specialty: 'Cardiology',
        license_number: 'CD12345',
        schedule_template: {
          monday: { available: true, start_time: '08:00', end_time: '16:00', lunch_start: '12:00', lunch_end: '13:00' },
          tuesday: { available: true, start_time: '08:00', end_time: '16:00', lunch_start: '12:00', lunch_end: '13:00' },
          wednesday: { available: true, start_time: '08:00', end_time: '16:00', lunch_start: '12:00', lunch_end: '13:00' },
          thursday: { available: true, start_time: '08:00', end_time: '16:00', lunch_start: '12:00', lunch_end: '13:00' },
          friday: { available: false },
          saturday: { available: false },
          sunday: { available: false }
        }
      },
      {
        name: 'Dr. Emily Rodriguez',
        email: 'emily.rodriguez@alliancewcs.com',
        phone: '555-0103',
        specialty: 'Pediatrics',
        license_number: 'PD12345',
        schedule_template: {
          monday: { available: true, start_time: '10:00', end_time: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
          tuesday: { available: true, start_time: '10:00', end_time: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
          wednesday: { available: true, start_time: '10:00', end_time: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
          thursday: { available: true, start_time: '10:00', end_time: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
          friday: { available: true, start_time: '10:00', end_time: '16:00', lunch_start: '13:00', lunch_end: '14:00' },
          saturday: { available: true, start_time: '09:00', end_time: '13:00' },
          sunday: { available: false }
        }
      }
    ];

    const providerIds = [];
    for (const provider of providerData) {
      const result = await pool.query(`
        INSERT INTO providers (name, email, phone, specialty, license_number, schedule_template)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (email) DO UPDATE SET name = $1
        RETURNING id
      `, [provider.name, provider.email, provider.phone, provider.specialty, provider.license_number, JSON.stringify(provider.schedule_template)]);
      providerIds.push(result.rows[0].id);
    }

    console.log(`Created ${providerIds.length} providers`);

    // Create sample patients
    const patientData = [
      {
        first_name: 'John',
        last_name: 'Smith',
        email: 'john.smith@email.com',
        phone: '555-1001',
        dob: '1985-06-15',
        address: { street: '123 Main St', city: 'Austin', state: 'TX', zip: '78701' },
        insurance_info: { provider: 'Blue Cross Blue Shield', policy_number: 'BC123456789', group_number: 'GRP001' }
      },
      {
        first_name: 'Maria',
        last_name: 'Garcia',
        email: 'maria.garcia@email.com',
        phone: '555-1002',
        dob: '1990-03-22',
        address: { street: '456 Oak Ave', city: 'Austin', state: 'TX', zip: '78702' },
        insurance_info: { provider: 'Aetna', policy_number: 'AET987654321', group_number: 'GRP002' }
      },
      {
        first_name: 'Robert',
        last_name: 'Johnson',
        email: 'robert.johnson@email.com',
        phone: '555-1003',
        dob: '1978-11-08',
        address: { street: '789 Pine Rd', city: 'Austin', state: 'TX', zip: '78703' },
        insurance_info: { provider: 'UnitedHealth', policy_number: 'UH456789123', group_number: 'GRP003' }
      },
      {
        first_name: 'Sarah',
        last_name: 'Williams',
        email: 'sarah.williams@email.com',
        phone: '555-1004',
        dob: '1995-08-14',
        address: { street: '321 Elm St', city: 'Austin', state: 'TX', zip: '78704' },
        insurance_info: { provider: 'Cigna', policy_number: 'CIG789123456', group_number: 'GRP004' }
      },
      {
        first_name: 'David',
        last_name: 'Brown',
        email: 'david.brown@email.com',
        phone: '555-1005',
        dob: '1970-12-03',
        address: { street: '654 Maple Dr', city: 'Austin', state: 'TX', zip: '78705' },
        insurance_info: { provider: 'Humana', policy_number: 'HUM321654987', group_number: 'GRP005' }
      },
      {
        first_name: 'Lisa',
        last_name: 'Davis',
        email: 'lisa.davis@email.com',
        phone: '555-1006',
        dob: '1988-04-18',
        address: { street: '987 Cedar Ln', city: 'Austin', state: 'TX', zip: '78706' },
        insurance_info: { provider: 'Kaiser Permanente', policy_number: 'KP654987321', group_number: 'GRP006' }
      },
      {
        first_name: 'Michael',
        last_name: 'Wilson',
        email: 'michael.wilson@email.com',
        phone: '555-1007',
        dob: '1983-09-27',
        address: { street: '147 Birch Ave', city: 'Austin', state: 'TX', zip: '78707' },
        insurance_info: { provider: 'Blue Cross Blue Shield', policy_number: 'BC987321654', group_number: 'GRP007' }
      },
      {
        first_name: 'Jennifer',
        last_name: 'Taylor',
        email: 'jennifer.taylor@email.com',
        phone: '555-1008',
        dob: '1992-01-11',
        address: { street: '258 Spruce St', city: 'Austin', state: 'TX', zip: '78708' },
        insurance_info: { provider: 'Aetna', policy_number: 'AET123987456', group_number: 'GRP008' }
      }
    ];

    const patientIds = [];
    for (const patient of patientData) {
      const result = await pool.query(`
        INSERT INTO patients (first_name, last_name, email, phone, dob, address, insurance_info)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (email) DO UPDATE SET first_name = $1, last_name = $2
        RETURNING id
      `, [patient.first_name, patient.last_name, patient.email, patient.phone, patient.dob, JSON.stringify(patient.address), JSON.stringify(patient.insurance_info)]);
      patientIds.push(result.rows[0].id);
    }

    console.log(`Created ${patientIds.length} patients`);

    // Create sample appointments for today and tomorrow
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = [
      // Today's appointments
      { patient_id: patientIds[0], provider_id: providerIds[0], date: today, start_time: '09:00', end_time: '09:30', type: 'consultation', status: 'scheduled' },
      { patient_id: patientIds[1], provider_id: providerIds[0], date: today, start_time: '10:00', end_time: '10:30', type: 'follow-up', status: 'confirmed' },
      { patient_id: patientIds[2], provider_id: providerIds[1], date: today, start_time: '09:30', end_time: '10:00', type: 'consultation', status: 'checked-in' },
      { patient_id: patientIds[3], provider_id: providerIds[1], date: today, start_time: '11:00', end_time: '11:30', type: 'procedure', status: 'completed' },
      { patient_id: patientIds[4], provider_id: providerIds[2], date: today, start_time: '14:00', end_time: '14:30', type: 'consultation', status: 'in-progress' },
      
      // Tomorrow's appointments
      { patient_id: patientIds[5], provider_id: providerIds[0], date: tomorrow, start_time: '09:00', end_time: '09:30', type: 'consultation', status: 'scheduled' },
      { patient_id: patientIds[6], provider_id: providerIds[1], date: tomorrow, start_time: '10:00', end_time: '10:30', type: 'follow-up', status: 'confirmed' },
      { patient_id: patientIds[7], provider_id: providerIds[2], date: tomorrow, start_time: '15:00', end_time: '15:30', type: 'wellness', status: 'scheduled' },
    ];

    for (const apt of appointments) {
      const dateStr = apt.date.toISOString().split('T')[0];
      await pool.query(`
        INSERT INTO appointments (patient_id, provider_id, appointment_date, start_time, end_time, appointment_type, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
      `, [apt.patient_id, apt.provider_id, dateStr, apt.start_time, apt.end_time, apt.type, apt.status]);
    }

    console.log(`Created ${appointments.length} appointments`);

    // Create sample insurance verifications
    for (let i = 0; i < 5; i++) {
      await pool.query(`
        INSERT INTO insurance_verifications (patient_id, insurance_data, status, verified_at)
        VALUES ($1, $2, 'verified', NOW() - INTERVAL '${Math.floor(Math.random() * 30)} days')
        ON CONFLICT DO NOTHING
      `, [patientIds[i], JSON.stringify({
        coverage: 'Active',
        copay: '$25',
        deductible: '$500',
        out_of_pocket_max: '$2000',
        covered_services: ['Office visits', 'Preventive care', 'Laboratory tests']
      })]);
    }

    console.log('Created sample insurance verifications');

    console.log('\n✅ Sample data creation completed successfully!');
    console.log('\nYou can now:');
    console.log('1. Access the admin panel at: http://alliancewcs.hattysites.com');
    console.log('2. Login with: admin@alliancewcs.com / Alliance2026!');
    console.log('3. View the scheduling dashboard, patients, and appointments');

  } catch (error) {
    console.error('Error creating sample data:', error);
  } finally {
    await pool.end();
  }
}

createSampleData();