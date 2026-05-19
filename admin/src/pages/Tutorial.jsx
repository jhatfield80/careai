import React, { useState, useEffect } from 'react';

const Tutorial = () => {
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [currentSection, setCurrentSection] = useState('overview');

  const tutorialSections = [
    {
      id: 'overview',
      title: 'Platform Overview',
      icon: '🏥',
      description: 'Get familiar with the CareAI AI automation platform',
      steps: [
        {
          id: 'overview-1',
          title: 'Welcome to CareAI',
          content: `CareAI is a comprehensive healthcare AI automation platform that streamlines your workflow from referral intake to case completion. Our intelligent agents handle routine tasks so your team can focus on patient care.`,
          action: 'Navigate to Dashboard'
        },
        {
          id: 'overview-2',
          title: 'Dashboard Navigation',
          content: `The sidebar contains all major sections:
          • 📊 Dashboard - Main overview and metrics
          • 🔄 Pipeline - Referral workflow management  
          • 👤 Patients - Patient directory and records
          • 🩹 Wounds - Wound tracking and healing rates
          • 💰 Expenses - Budget and expense management
          • 🤖 AI Agents - Automation control center`,
          action: 'Explore the sidebar navigation'
        },
        {
          id: 'overview-3',
          title: 'Real-time Updates',
          content: `The platform provides real-time notifications in the top-right corner. The bell icon shows alerts for:
          • New referrals received
          • Stalled wounds detected
          • Upcoming appointments
          • Agent errors or important status changes`,
          action: 'Check the notification bell'
        }
      ]
    },
    {
      id: 'referrals',
      title: 'Referral Management',
      icon: '📬',
      description: 'Learn how to manage incoming referrals and move them through the pipeline',
      steps: [
        {
          id: 'referrals-1',
          title: 'Intake Process',
          content: `Our AI Email Agent automatically monitors intake@careai.com and:
          • Extracts patient information from referral emails
          • Matches patients to existing records
          • Detects insurance information
          • Flags incomplete referrals for human review`,
          action: 'Check the Intake Queue'
        },
        {
          id: 'referrals-2',
          title: 'Pipeline Status Tracking',
          content: `The Pipeline view shows referrals organized by status:
          • NEW_REFERRAL - Just received
          • INTAKE_COMPLETE - Information verified
          • INSURANCE_PENDING - Awaiting verification
          • READY_TO_SCHEDULE - Ready for appointments
          • SCHEDULED - Appointment booked
          • COMPLETED - Case closed`,
          action: 'Visit Pipeline page'
        },
        {
          id: 'referrals-3',
          title: 'Moving Referrals Forward',
          content: `Click on any referral to view details and take actions:
          • Update patient information
          • Add contact attempts
          • Schedule appointments
          • Move to next status
          • Add notes and documentation`,
          action: 'Practice updating a referral status'
        }
      ]
    },
    {
      id: 'scheduling',
      title: 'Appointment Scheduling',
      icon: '📅',
      description: 'Master the scheduling system and calendar management',
      steps: [
        {
          id: 'scheduling-1',
          title: 'Calendar Overview',
          content: `The Scheduling page provides multiple views:
          • Day view - Detailed schedule by provider
          • Week view - Weekly calendar overview
          • Month view - Monthly planning perspective
          
          Each appointment shows patient name, type, and current status.`,
          action: 'Switch between calendar views'
        },
        {
          id: 'scheduling-2',
          title: 'Booking Appointments',
          content: `To schedule an appointment:
          1. Click "Schedule Appointment" button
          2. Select patient and provider
          3. Choose date/time slot
          4. Set appointment type and duration
          5. Add any special notes
          
          The system automatically checks for conflicts and availability.`,
          action: 'Try scheduling a test appointment'
        },
        {
          id: 'scheduling-3',
          title: 'Ready to Schedule Queue',
          content: `The bottom section shows referrals ready for scheduling with:
          • Patient information and contact details
          • Referring provider
          • Service requested
          • Priority level
          
          Click "Schedule" to quickly book from this queue.`,
          action: 'Review the Ready to Schedule queue'
        }
      ]
    },
    {
      id: 'patients',
      title: 'Patient Management',
      icon: '👤',
      description: 'Learn how to manage patient records and information',
      steps: [
        {
          id: 'patients-1',
          title: 'Patient Directory',
          content: `The Patients page provides a searchable directory with:
          • Full patient profiles
          • Contact information
          • Insurance details
          • Medical history
          • Linked referrals and appointments
          
          Use the search bar to quickly find patients.`,
          action: 'Search for a patient'
        },
        {
          id: 'patients-2',
          title: 'Patient Profiles',
          content: `Click on any patient to view their complete profile:
          • Demographics and contact info
          • Insurance and coverage details
          • Medical history and allergies
          • Current medications
          • All referrals and appointments
          • Wound tracking (if applicable)`,
          action: 'View a patient profile'
        },
        {
          id: 'patients-3',
          title: 'Adding New Patients',
          content: `To add a new patient:
          1. Click "Add Patient" button
          2. Fill in required information
          3. Add insurance details
          4. Include medical history
          5. Save the record
          
          The system will check for duplicates automatically.`,
          action: 'Practice adding a patient'
        }
      ]
    },
    {
      id: 'wounds',
      title: 'Wound Tracking',
      icon: '🩹',
      description: 'Monitor wound healing and track patient outcomes',
      steps: [
        {
          id: 'wounds-1',
          title: 'Wound Dashboard',
          content: `The Wounds page tracks healing progress with:
          • Total active and healed wounds
          • Average healing rates
          • Stalled wound alerts (less than 20% healing)
          • Detailed tracking by location and type
          
          Red alerts highlight wounds needing attention.`,
          action: 'Review wound statistics'
        },
        {
          id: 'wounds-2',
          title: 'Adding Wound Records',
          content: `To track a new wound:
          1. Click "Add Wound" 
          2. Select the patient
          3. Specify location and type
          4. Enter initial measurements
          5. Set healing rate percentage
          6. Track progress over time`,
          action: 'Add a sample wound record'
        },
        {
          id: 'wounds-3',
          title: 'Monitoring Progress',
          content: `The wound table shows:
          • Patient information
          • Wound location and type
          • Current healing percentage
          • Days since onset
          • Healing status (progressing, stalled, etc.)
          
          Update healing rates regularly for accurate tracking.`,
          action: 'Update a wound healing rate'
        }
      ]
    },
    {
      id: 'ai-agents',
      title: 'AI Agent Management',
      icon: '🤖',
      description: 'Control and monitor your automation agents',
      steps: [
        {
          id: 'agents-1',
          title: 'Agent Control Center',
          content: `The AI Agents page shows all automation agents:
          • Status (active, stopped, error)
          • Last run time and processing count
          • Success rates and performance metrics
          • Individual capabilities and descriptions
          
          Green indicators mean agents are running properly.`,
          action: 'Check agent status dashboard'
        },
        {
          id: 'agents-2',
          title: 'Managing Agents',
          content: `For each agent you can:
          • Start/Stop - Toggle agent on or off
          • Restart - Restart if there are issues
          • View Logs - Check recent activity
          • Monitor Performance - Track success rates
          
          Most agents should remain active for optimal workflow.`,
          action: 'Try stopping and starting an agent'
        },
        {
          id: 'agents-3',
          title: 'Understanding Agent Types',
          content: `Key agents include:
          • Email Agent - Processes incoming referrals
          • Scheduling Agent - Books appointments automatically
          • Insurance Agent - Verifies coverage
          • Monday Sync - Updates external boards
          • Wound Monitor - Tracks healing progress
          • Reporting Agent - Generates analytics`,
          action: 'Review individual agent capabilities'
        }
      ]
    },
    {
      id: 'ai-chat',
      title: 'AI Chat Assistant',
      icon: '💬',
      description: 'Use natural language commands to control the platform',
      steps: [
        {
          id: 'chat-1',
          title: 'Chat Widget Location',
          content: `Look for the floating chat button in the bottom-right corner of any page. This AI assistant can help you:
          • Find information quickly
          • Execute common tasks
          • Navigate the platform
          • Get status updates
          
          The chat is available on every page.`,
          action: 'Find the chat widget'
        },
        {
          id: 'chat-2',
          title: 'Natural Language Commands',
          content: `Try these example commands:
          • "Show me all uncontacted patients"
          • "Create a referral for John Smith"
          • "Schedule appointment for patient #5"
          • "What's the status of the Munoz referral?"
          • "Show wound healing rates for this week"
          
          Use natural language - no special syntax needed.`,
          action: 'Try a chat command'
        },
        {
          id: 'chat-3',
          title: 'Chat Capabilities',
          content: `The AI assistant can:
          • Search and filter data
          • Create new records
          • Update existing information
          • Generate reports
          • Provide system status
          • Navigate between pages
          
          Think of it as your digital assistant for the platform.`,
          action: 'Ask the AI to show you something specific'
        }
      ]
    },
    {
      id: 'integrations',
      title: 'Integrations',
      icon: '🔗',
      description: 'Connect external systems and configure integrations',
      steps: [
        {
          id: 'integrations-1',
          title: 'Integration Overview',
          content: `CareAI connects with:
          • Monday.com - Project and case management
          • CareStitch - Primary EHR system
          • Microsoft Graph - Email processing
          • ElevenLabs - Voice automation
          • Insurance verification services
          
          All integrations are configured in the Integrations page.`,
          action: 'Visit the Integrations page'
        },
        {
          id: 'integrations-2',
          title: 'CareStitch Integration',
          content: `CareStitch serves as our primary EHR:
          • Patient records sync automatically
          • Cases are created for scheduled appointments
          • Clinical data flows bidirectionally
          • Status updates reflect in both systems
          
          This is the most critical integration for clinical workflow.`,
          action: 'Check CareStitch connection status'
        },
        {
          id: 'integrations-3',
          title: 'Managing Connections',
          content: `For each integration you can:
          • View connection status
          • Test connectivity
          • Update credentials
          • Configure sync settings
          • Monitor data flow
          
          Keep integrations active for optimal automation.`,
          action: 'Review integration settings'
        }
      ]
    }
  ];

  useEffect(() => {
    // Load completed steps from localStorage
    const saved = localStorage.getItem('tutorial_progress');
    if (saved) {
      setCompletedSteps(new Set(JSON.parse(saved)));
    }
  }, []);

  const markStepComplete = (stepId) => {
    const newCompleted = new Set([...completedSteps, stepId]);
    setCompletedSteps(newCompleted);
    localStorage.setItem('tutorial_progress', JSON.stringify([...newCompleted]));
  };

  const resetProgress = () => {
    setCompletedSteps(new Set());
    localStorage.removeItem('tutorial_progress');
  };

  const currentSectionData = tutorialSections.find(s => s.id === currentSection);
  const totalSteps = tutorialSections.reduce((total, section) => total + section.steps.length, 0);
  const completedCount = completedSteps.size;
  const progressPercent = Math.round((completedCount / totalSteps) * 100);

  return (
    <div className="p-6 bg-gray-950 min-h-screen text-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Platform Tutorial</h1>
            <p className="text-gray-400 mt-1">Learn to master the CareAI automation platform</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-white font-medium">{completedCount} / {totalSteps} steps completed</div>
              <div className="text-gray-400 text-sm">{progressPercent}% progress</div>
            </div>
            <button
              onClick={resetProgress}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Reset Progress
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 mb-8">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold">Overall Progress</h3>
            <span className="text-green-400 font-medium">{progressPercent}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3">
            <div 
              className="bg-green-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Section Menu */}
          <div className="lg:col-span-1">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 sticky top-6">
              <h3 className="text-lg font-semibold mb-4">Tutorial Sections</h3>
              <nav className="space-y-2">
                {tutorialSections.map(section => {
                  const sectionCompleted = section.steps.every(step => completedSteps.has(step.id));
                  const sectionProgress = section.steps.filter(step => completedSteps.has(step.id)).length;
                  
                  return (
                    <button
                      key={section.id}
                      onClick={() => setCurrentSection(section.id)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        currentSection === section.id
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{section.icon}</span>
                        <div className="flex-1">
                          <div className="font-medium">{section.title}</div>
                          <div className="text-sm opacity-75">
                            {sectionProgress}/{section.steps.length} steps
                          </div>
                        </div>
                        {sectionCompleted && (
                          <span className="text-green-400">✓</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Content Area */}
          <div className="lg:col-span-3">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
              <div className="flex items-center gap-4 mb-6">
                <span className="text-3xl">{currentSectionData.icon}</span>
                <div>
                  <h2 className="text-2xl font-bold">{currentSectionData.title}</h2>
                  <p className="text-gray-400">{currentSectionData.description}</p>
                </div>
              </div>

              <div className="space-y-6">
                {currentSectionData.steps.map((step, index) => {
                  const isCompleted = completedSteps.has(step.id);
                  
                  return (
                    <div key={step.id} className={`border rounded-lg p-6 transition-colors ${
                      isCompleted
                        ? 'border-green-600 bg-green-900/20'
                        : 'border-gray-700 bg-gray-800'
                    }`}>
                      <div className="flex items-start gap-4">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          isCompleted
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-700 text-gray-300'
                        }`}>
                          {isCompleted ? '✓' : index + 1}
                        </div>
                        
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold mb-3">{step.title}</h3>
                          
                          <div className="prose prose-invert max-w-none mb-4">
                            {step.content.split('\n').map((paragraph, idx) => (
                              <p key={idx} className="text-gray-300 mb-2 whitespace-pre-line">
                                {paragraph}
                              </p>
                            ))}
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="bg-purple-900/50 border border-blue-700 rounded-lg px-4 py-2">
                              <span className="text-purple-400 text-sm font-medium">
                                💡 Action: {step.action}
                              </span>
                            </div>
                            
                            {!isCompleted && (
                              <button
                                onClick={() => markStepComplete(step.id)}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                              >
                                Mark Complete
                              </button>
                            )}
                            
                            {isCompleted && (
                              <span className="text-green-400 text-sm font-medium">
                                ✅ Completed
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Section Navigation */}
              <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-700">
                <button
                  onClick={() => {
                    const currentIndex = tutorialSections.findIndex(s => s.id === currentSection);
                    if (currentIndex > 0) {
                      setCurrentSection(tutorialSections[currentIndex - 1].id);
                    }
                  }}
                  disabled={tutorialSections.findIndex(s => s.id === currentSection) === 0}
                  className="bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  ← Previous Section
                </button>

                <button
                  onClick={() => {
                    const currentIndex = tutorialSections.findIndex(s => s.id === currentSection);
                    if (currentIndex < tutorialSections.length - 1) {
                      setCurrentSection(tutorialSections[currentIndex + 1].id);
                    }
                  }}
                  disabled={tutorialSections.findIndex(s => s.id === currentSection) === tutorialSections.length - 1}
                  className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Next Section →
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Completion Celebration */}
        {completedCount === totalSteps && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-lg p-8 max-w-md mx-4 text-center">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-white mb-4">Congratulations!</h2>
              <p className="text-gray-300 mb-6">
                You've completed the CareAI tutorial! You're now ready to efficiently manage 
                healthcare automation workflows.
              </p>
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tutorial;