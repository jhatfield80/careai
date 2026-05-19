# AdvancedMD Integration for AllianceWCS

This document explains how to use the AdvancedMD API integration in AllianceWCS.

## 🏥 Overview

The AdvancedMD integration allows AllianceWCS to:
- Connect to AdvancedMD EHR systems
- Import patient demographics and clinical data
- Sync patient records automatically
- Bridge intake workflows with existing EHR data

## 🔧 Setup Complete

The integration has been configured with:
- ✅ API credentials stored securely in environment variables
- ✅ Database schema updated for AdvancedMD patient IDs
- ✅ API routes created for all AdvancedMD operations
- ✅ Admin interface for testing and managing integration

## 🌐 Accessing the Integration

1. **Login to AllianceWCS Admin Panel:**
   - URL: https://alliancewcs.hattysites.com
   - Email: admin@alliancewcs.com
   - Password: Hatty1!

2. **Navigate to AdvancedMD Integration:**
   - Click "AdvancedMD" in the navigation menu
   - You'll see the integration dashboard

## 🧪 Testing the Connection

1. **Enter AdvancedMD Credentials:**
   - Username: Your AdvancedMD login email
   - Password: Your AdvancedMD login password

2. **Click "Test Connection":**
   - This will authenticate with AdvancedMD
   - Show available patients you have access to
   - Display connection status and patient count

## 📋 Importing Patients

### Individual Import
1. After successful connection test, you'll see a patient list
2. Click "View Details" to see patient demographics and clinical data
3. Click "Import" to add the patient to AllianceWCS

### Bulk Import
1. Click "Import All Patients" to sync all accessible patients
2. The system will import demographics, allergies, medications, and problems
3. Progress and results will be displayed

## 🔍 Patient Data Imported

For each patient, the system imports:

### Demographics
- Name, DOB, Gender, Language
- Address information
- AdvancedMD Patient ID (for future sync)

### Clinical Data
- **Allergies:** Known allergies and reactions
- **Medications:** Current medications and dosages
- **Problems:** Diagnosis codes and conditions
- **Vital Signs:** Recent measurements
- **Care Team:** Assigned providers

## 📊 API Endpoints

The integration provides these endpoints:

### Authentication & Testing
- `POST /api/advancedmd/test-connection` - Test API connection
- `POST /api/advancedmd/authenticate` - Authenticate user
- `GET /api/advancedmd/status` - Check configuration status

### Patient Data
- `GET /api/advancedmd/patient/:id/demographics` - Get patient demographics
- `GET /api/advancedmd/patient/:id/clinical` - Get clinical data
- `POST /api/advancedmd/import-patient/:id` - Import single patient
- `POST /api/advancedmd/sync-all-patients` - Import all patients

## 🔒 Security & Configuration

### Environment Variables
```bash
ADVANCEDMD_API_KEY=AiiK1KsYdc87aWtAJlDTAovgGw1MWlORMfoHjyIFklRslAmu
ADVANCEDMD_API_SECRET=G5LtZKJhGv2GiYbQrHrYRPWUDAJCK5rnBkxfqPX0WyW4UGRrJ6BwWmbxU4WxbFXp
ADVANCEDMD_OFFICE_KEY=970024
ADVANCEDMD_APP_ID=c1d6ade5-fa34-44ae-9de2-8c22ef25265f
```

### Database Schema
New columns added to `patients` table:
- `advancedmd_patient_id` - Unique AdvancedMD patient identifier
- `medical_history` - JSON medical history data
- `allergies` - JSON array of allergies
- `current_medications` - JSON array of medications
- `source` - Import source tracking
- `status` - Patient status

## 🚀 Integration Workflow

1. **Patient refers to AllianceWCS** (email, phone, etc.)
2. **Check if patient exists** in AdvancedMD using search
3. **Import existing data** if found, or create new record
4. **Link referral** to AdvancedMD patient ID
5. **Sync updates** periodically

## ⚠️ Limitations & Notes

### Current API Limitations
- **Read-only access** - Cannot create/modify AdvancedMD records
- **Patient Portal API** - Limited to data accessible to authenticated user
- **No scheduling** - Cannot create appointments in AdvancedMD
- **No provider calendars** - Cannot access provider schedules

### Future Enhancements
To get full practice management capabilities, need:
- **Connect APIs** (write access) from AdvancedMD
- **Practice-level authentication** (not patient-level)
- **Provider calendar integration**
- **Appointment creation APIs**

## 🔄 Workflow Integration

### Email Intake Enhancement
```javascript
// When processing intake emails, check for existing patients
const existingPatient = await findByAdvancedMDId(patientInfo.id);
if (existingPatient) {
    // Use existing patient data
    referral.patient_id = existingPatient.id;
} else {
    // Import from AdvancedMD if available
    const advancedMDData = await importFromAdvancedMD(patientInfo);
}
```

### Referral Processing
```javascript
// Enhanced referral processing with AdvancedMD lookup
async function processReferral(emailData) {
    // 1. Extract patient info from email
    const patientInfo = await parsePatientData(emailData);
    
    // 2. Search AdvancedMD for existing patient
    const advancedMDPatient = await searchAdvancedMD(patientInfo);
    
    // 3. Import if found
    if (advancedMDPatient) {
        await importAdvancedMDPatient(advancedMDPatient.id);
    }
    
    // 4. Create referral with enhanced data
    await createReferral(patientInfo, advancedMDPatient?.id);
}
```

## 📞 Next Steps

1. **Test the integration** with your AdvancedMD credentials
2. **Import key patients** to validate data quality
3. **Request Connect API access** from AdvancedMD for write capabilities
4. **Integrate with intake workflows** for automatic patient lookup

## 🆘 Troubleshooting

### Authentication Issues
- Verify AdvancedMD login credentials
- Check office key (970024) is correct
- Ensure user has patient access permissions

### API Errors
- Check server logs: `pm2 logs api`
- Verify environment variables are set
- Test with curl commands

### Data Import Issues
- Check database connection
- Verify patient table schema
- Review import logs in admin panel

## 📧 Support

For integration issues, check:
1. **Server logs:** `pm2 logs`
2. **Database status:** Run migration script
3. **API status:** Visit `/api/advancedmd/status`
4. **Network connectivity:** Test AdvancedMD API directly

Ready to revolutionize your healthcare intake process! 🚀