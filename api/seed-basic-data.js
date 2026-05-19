require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'alliancewcs',
  user: 'alliancewcs',
  password: process.env.POSTGRES_PASSWORD
});

async function seedBasicData() {
  try {
    console.log('Seeding basic data...');

    // Create a sample provider
    const provider = await pool.query(`
      INSERT INTO providers (name, email, phone, specialty, license_number, schedule_template)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO UPDATE SET name = $1
      RETURNING id
    `, [
      'Dr. Sarah Johnson',
      'sarah.johnson@alliancewcs.com', 
      '555-0101',
      'Family Medicine',
      'FM12345',
      JSON.stringify({
        monday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
        tuesday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
        wednesday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
        thursday: { available: true, start_time: '09:00', end_time: '17:00', lunch_start: '12:00', lunch_end: '13:00' },
        friday: { available: true, start_time: '09:00', end_time: '15:00', lunch_start: '12:00', lunch_end: '13:00' },
        saturday: { available: false },
        sunday: { available: false }
      })
    ]);
    
    const providerId = provider.rows[0].id;
    console.log('Created provider:', providerId);

    // Create sample patients
    const patients = [
      ['John', 'Smith', 'john.smith@email.com', '555-1001', '1985-06-15'],
      ['Maria', 'Garcia', 'maria.garcia@email.com', '555-1002', '1990-03-22'],
      ['Robert', 'Johnson', 'robert.johnson@email.com', '555-1003', '1978-11-08']
    ];

    const patientIds = [];
    for (const [first, last, email, phone, dob] of patients) {
      const result = await pool.query(`
        INSERT INTO patients (first_name, last_name, email, phone, dob, address, insurance_info)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (email) DO UPDATE SET first_name = $1, last_name = $2
        RETURNING id
      `, [
        first, last, email, phone, dob,
        JSON.stringify({ street: '123 Main St', city: 'Austin', state: 'TX', zip: '78701' }),
        JSON.stringify({ provider: 'Blue Cross Blue Shield', policy_number: 'BC123456789', group_number: 'GRP001' })
      ]);
      patientIds.push(result.rows[0].id);
    }
    
    console.log('Created patients:', patientIds.length);

    // Create sample appointments for today
    const today = new Date().toISOString().split('T')[0];
    const appointments = [
      { patientId: patientIds[0], time: '09:00', endTime: '09:30', type: 'consultation', status: 'scheduled' },
      { patientId: patientIds[1], time: '10:00', endTime: '10:30', type: 'follow-up', status: 'confirmed' },
      { patientId: patientIds[2], time: '14:00', endTime: '14:30', type: 'consultation', status: 'scheduled' }
    ];

    for (const apt of appointments) {
      await pool.query(`
        INSERT INTO appointments (patient_id, provider_id, appointment_date, start_time, end_time, appointment_type, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
      `, [apt.patientId, providerId, today, apt.time, apt.endTime, apt.type, apt.status]);
    }

    console.log('Created appointments:', appointments.length);
    console.log('✅ Basic data seeded successfully!');
    
  } catch (error) {
    console.error('Error seeding data:', error.message);
  } finally {
    await pool.end();
  }
}

seedBasicData();