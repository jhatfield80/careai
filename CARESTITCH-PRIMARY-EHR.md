# CareStitch as Primary EHR System

**MAJOR ARCHITECTURE UPDATE:** CareStitch has replaced AdvancedMD as the primary EHR system for AllianceWCS.

## Changes Made

### 🏥 Navigation & UI Updates
- **Navigation**: Changed "🏥 AdvancedMD" → "🏥 CareStitch" (primary position)
- **Primary EHR Page**: `/carestitch` is now the main EHR dashboard
- **Integrations Page**: CareStitch featured as "PRIMARY EHR" with prominent positioning
- **AdvancedMD**: Moved to "Legacy Systems" section in integrations

### 🔄 Pipeline Integration  
- **Referral Flow**: referral → intake → insurance verify → schedule → **CareStitch** (not AdvancedMD)
- **Auto-Case Creation**: When appointments are scheduled → automatically creates CareStitch case
- **Patient Sync**: Auto-syncs patients to CareStitch when appointments are created
- **Status Sync**: CareStitch case status updates automatically update referral pipeline status

### 🛠 Enhanced CareStitch Features
- **OAuth 2.0 Integration**: Full OAuth flow with secure token management  
- **Patient Management**: Comprehensive patient sync and EHR record creation
- **Clinical Tools**: Chart creation, encounter documentation, care plans
- **Dashboard**: EHR statistics, sync status, case management overview
- **Full EHR Sync**: Bulk sync of all patient records, charts, and medical history

### 📊 New API Endpoints
```
/api/carestitch/status                    # Connection health check
/api/carestitch/sync-patients            # Sync patient records  
/api/carestitch/sync-all-records         # Full EHR sync
/api/carestitch/submit-case              # Create case/visit
/api/carestitch/patients/:id/create-chart # Create patient chart
/api/carestitch/encounters               # Document encounters
/api/carestitch/dashboard                # EHR metrics
/api/carestitch/clinicians/availability  # Check availability
/api/carestitch/visits/status            # Status updates
```

### 🔗 OAuth Framework
- **Universal OAuth Support**: Works for CareStitch, Athenahealth, Epic, etc.
- **Secure State Management**: CSRF protection with state parameters
- **Token Refresh**: Automatic access token refresh logic
- **Integration Page**: OAuth "Connect" buttons alongside manual API key setup

## Database Schema Updates

```sql
-- New tables for CareStitch integration
CREATE TABLE oauth_states (
    id SERIAL PRIMARY KEY,
    state VARCHAR(64) UNIQUE NOT NULL,
    service VARCHAR(50) NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE carestitch_cases (
    id SERIAL PRIMARY KEY,
    referral_id INT,
    appointment_id INT,
    carestitch_case_id VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Enhanced patients table
ALTER TABLE patients ADD COLUMN carestitch_patient_id VARCHAR(100);
```

## Workflow Changes

### Old Flow (AdvancedMD)
```
Referral → Schedule → AdvancedMD Chart Creation → Manual Case Management
```

### New Flow (CareStitch Primary)
```
Referral → Schedule → Auto-Sync to CareStitch → Auto-Create Case → Status Sync → Clinician Assignment
```

## Migration Notes

- **AdvancedMD**: Still available as legacy integration
- **Backward Compatibility**: Existing AdvancedMD integrations continue to work
- **Primary Workflows**: All new workflows use CareStitch by default
- **Data Migration**: Use "Full EHR Sync" to migrate existing patient data

## Benefits

✅ **Unified Platform**: Single system for EHR + scheduling + care coordination  
✅ **Automated Workflows**: Reduced manual steps in referral-to-care pipeline  
✅ **Real-time Sync**: Live status updates between systems  
✅ **OAuth Security**: Modern authentication vs legacy API keys  
✅ **Comprehensive EHR**: Full clinical documentation capabilities  
✅ **Scalable Architecture**: Ready for multi-EHR support via OAuth framework  

---

**Status**: ✅ LIVE - CareStitch is now the primary EHR system  
**Access**: http://localhost:4101/carestitch  
**Integration**: http://localhost:4101/integrations  