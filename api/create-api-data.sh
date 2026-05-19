#!/bin/bash

# Get auth token
TOKEN=$(curl -s -X POST http://localhost:4101/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@alliancewcs.com","password":"Alliance2026!"}' | \
  grep -o '"token":"[^"]*"' | cut -d'"' -f4)

echo "Got token: $TOKEN"

# Create a provider
echo "Creating provider..."
curl -s -X POST http://localhost:4101/api/providers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Dr. Sarah Johnson",
    "email": "sarah.johnson@alliancewcs.com",
    "phone": "555-0101",
    "specialty": "Family Medicine",
    "license_number": "FM12345",
    "schedule_template": {
      "monday": {"available": true, "start_time": "09:00", "end_time": "17:00"},
      "tuesday": {"available": true, "start_time": "09:00", "end_time": "17:00"},
      "wednesday": {"available": true, "start_time": "09:00", "end_time": "17:00"},
      "thursday": {"available": true, "start_time": "09:00", "end_time": "17:00"},
      "friday": {"available": true, "start_time": "09:00", "end_time": "15:00"}
    }
  }'

echo ""
echo "Creating patients..."

# Create patients
curl -s -X POST http://localhost:4101/api/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "first_name": "John",
    "last_name": "Smith", 
    "email": "john.smith@email.com",
    "phone": "555-1001",
    "dob": "1985-06-15",
    "address": {"street": "123 Main St", "city": "Austin", "state": "TX", "zip": "78701"},
    "insurance_info": {"provider": "Blue Cross Blue Shield", "policy_number": "BC123456789"}
  }'

curl -s -X POST http://localhost:4101/api/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "first_name": "Maria",
    "last_name": "Garcia",
    "email": "maria.garcia@email.com", 
    "phone": "555-1002",
    "dob": "1990-03-22",
    "address": {"street": "456 Oak Ave", "city": "Austin", "state": "TX", "zip": "78702"},
    "insurance_info": {"provider": "Aetna", "policy_number": "AET987654321"}
  }'

curl -s -X POST http://localhost:4101/api/patients \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "first_name": "Robert", 
    "last_name": "Johnson",
    "email": "robert.johnson@email.com",
    "phone": "555-1003",
    "dob": "1978-11-08",
    "address": {"street": "789 Pine Rd", "city": "Austin", "state": "TX", "zip": "78703"},
    "insurance_info": {"provider": "UnitedHealth", "policy_number": "UH456789123"}
  }'

echo ""
echo "Sample data created successfully!"
echo "You can now view the dashboard with real data!"