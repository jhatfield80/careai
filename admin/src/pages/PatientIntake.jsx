import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const PatientIntake = () => {
  const { apiFetch } = useAuth();
  const [formTemplate, setFormTemplate] = useState(null);
  const [formData, setFormData] = useState({});
  const [currentSection, setCurrentSection] = useState(0);
  const [validation, setValidation] = useState({ valid: true, errors: [], warnings: [] });
  const [suggestions, setSuggestions] = useState([]);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedIntake, setCompletedIntake] = useState(null);

  useEffect(() => {
    loadFormTemplate();
  }, []);

  useEffect(() => {
    // Real-time validation
    const debounceTimer = setTimeout(() => {
      if (Object.keys(formData).length > 0) {
        validateForm();
      }
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [formData]);

  const loadFormTemplate = async () => {
    try {
      const template = await apiFetch('/intake/form/template');
      setFormTemplate(template);
      
      // Initialize form data with empty values
      const initialData = {};
      template.sections.forEach(section => {
        section.fields.forEach(field => {
          initialData[field.id] = field.type === 'multi-select' || field.type === 'multi-text' ? [] : '';
        });
      });
      setFormData(initialData);
    } catch (error) {
      console.error('Error loading form template:', error);
    }
  };

  const validateForm = async () => {
    try {
      const result = await apiFetch('/intake/form/validate', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setValidation(result);
    } catch (error) {
      console.error('Validation error:', error);
    }
  };

  const getSuggestions = async (field, value) => {
    if (value.length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const result = await apiFetch('/intake/form/suggestions', {
        method: 'POST',
        body: JSON.stringify({
          field,
          partial_input: value,
          context: formData
        })
      });
      setSuggestions(result.suggestions || []);
    } catch (error) {
      console.error('Suggestions error:', error);
      setSuggestions([]);
    }
  };

  const handleFieldChange = (fieldId, value) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
    
    // Clear suggestions when value changes
    if (suggestions.length > 0) {
      setSuggestions([]);
    }
  };

  const handleSuggestionSelect = (fieldId, suggestion) => {
    handleFieldChange(fieldId, suggestion);
    setSuggestions([]);
  };

  const submitIntake = async () => {
    setIsSubmitting(true);
    
    try {
      const result = await apiFetch('/intake/patient/intake', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      
      setCompletedIntake(result);
      setAiAnalysis(result.ai_analysis);
    } catch (error) {
      console.error('Intake submission error:', error);
      alert('Error submitting intake. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field) => {
    const value = formData[field.id] || '';
    const fieldErrors = validation.errors.filter(e => e.field === field.id);
    const fieldWarnings = validation.warnings.filter(w => w.field === field.id);

    const baseClassName = `w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 ${
      fieldErrors.length > 0 ? 'border-red-500' : fieldWarnings.length > 0 ? 'border-yellow-500' : 'border-gray-300'
    }`;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
        return (
          <div className="relative">
            <input
              type={field.type}
              id={field.id}
              value={value}
              onChange={(e) => {
                handleFieldChange(field.id, e.target.value);
                if (field.id === 'chief_complaint' && e.target.value.length > 1) {
                  getSuggestions(field.id, e.target.value);
                }
              }}
              placeholder={field.label}
              required={field.required}
              className={baseClassName}
            />
            
            {/* AI Suggestions Dropdown */}
            {suggestions.length > 0 && (field.id === 'chief_complaint') && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    type="button"
                    className="w-full px-4 py-2 text-left hover:bg-blue-50 focus:bg-blue-50"
                    onClick={() => handleSuggestionSelect(field.id, suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            id={field.id}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClassName}
          />
        );

      case 'select':
        return (
          <select
            id={field.id}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
            className={baseClassName}
          >
            <option value="">Select {field.label}</option>
            {field.options.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        );

      case 'textarea':
        return (
          <div className="relative">
            <textarea
              id={field.id}
              value={value}
              onChange={(e) => {
                handleFieldChange(field.id, e.target.value);
                if (field.id === 'chief_complaint' && e.target.value.length > 1) {
                  getSuggestions(field.id, e.target.value);
                }
              }}
              placeholder={field.label}
              required={field.required}
              rows={4}
              className={baseClassName}
            />
            
            {/* AI Suggestions for textarea */}
            {suggestions.length > 0 && (field.id === 'chief_complaint') && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    type="button"
                    className="w-full px-4 py-2 text-left hover:bg-blue-50 focus:bg-blue-50"
                    onClick={() => handleSuggestionSelect(field.id, suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case 'multi-select':
        return (
          <div className="space-y-2">
            {field.options.map(option => (
              <label key={option} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={(value || []).includes(option)}
                  onChange={(e) => {
                    const currentValues = value || [];
                    if (e.target.checked) {
                      handleFieldChange(field.id, [...currentValues, option]);
                    } else {
                      handleFieldChange(field.id, currentValues.filter(v => v !== option));
                    }
                  }}
                  className="rounded border-gray-300 text-blue-600 focus:ring-purple-500"
                />
                <span className="text-sm">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'multi-text':
        const textValues = value || [];
        return (
          <div className="space-y-2">
            {textValues.map((textValue, index) => (
              <div key={index} className="flex space-x-2">
                <input
                  type="text"
                  value={textValue}
                  onChange={(e) => {
                    const newValues = [...textValues];
                    newValues[index] = e.target.value;
                    handleFieldChange(field.id, newValues);
                  }}
                  placeholder={`${field.label} ${index + 1}`}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded"
                />
                <button
                  type="button"
                  onClick={() => {
                    const newValues = textValues.filter((_, i) => i !== index);
                    handleFieldChange(field.id, newValues);
                  }}
                  className="px-3 py-2 text-red-600 hover:bg-red-50 rounded"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => handleFieldChange(field.id, [...textValues, ''])}
              className="text-blue-600 hover:bg-blue-50 px-3 py-2 rounded text-sm"
            >
              Add {field.label}
            </button>
          </div>
        );

      default:
        return (
          <input
            type="text"
            id={field.id}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            placeholder={field.label}
            required={field.required}
            className={baseClassName}
          />
        );
    }
  };

  if (completedIntake) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
          <div className="flex items-center">
            <svg className="h-6 w-6 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <h2 className="text-xl font-semibold text-green-800">Intake Completed Successfully!</h2>
          </div>
          <p className="text-green-700 mt-2">Patient ID: {completedIntake.patient_id}</p>
        </div>

        {aiAnalysis && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">AI Analysis Results</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Assessment</h4>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Urgency Score:</span> {aiAnalysis.urgency_score}/10</p>
                  <p><span className="font-medium">Specialty Needed:</span> {aiAnalysis.specialty_needed}</p>
                  <p><span className="font-medium">Recommended Duration:</span> {aiAnalysis.estimated_duration} minutes</p>
                  <p><span className="font-medium">Appointment Type:</span> {aiAnalysis.appointment_type_recommended}</p>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Recommendations</h4>
                <ul className="space-y-1 text-sm">
                  {aiAnalysis.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-blue-600 mr-2">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            
            {aiAnalysis.risk_factors.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium text-gray-700 mb-2">Risk Factors Identified</h4>
                <div className="flex flex-wrap gap-2">
                  {aiAnalysis.risk_factors.map((factor, index) => (
                    <span key={index} className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-sm">
                      {factor}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Next Steps</h3>
          <div className="space-y-3">
            {completedIntake.next_steps?.map((step, index) => (
              <div key={index} className="flex items-center space-x-3">
                <div className="h-6 w-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                  {index + 1}
                </div>
                <span className="text-gray-700">{step}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-6 flex space-x-4">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
            >
              Process Another Patient
            </button>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              Print Summary
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!formTemplate) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const currentSectionData = formTemplate.sections[currentSection];
  const progress = ((currentSection + 1) / formTemplate.sections.length) * 100;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">AI-Powered Patient Intake</h1>
        <p className="text-gray-600">Complete your medical intake form with AI assistance</p>
        
        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Section {currentSection + 1} of {formTemplate.sections.length}: {currentSectionData.title}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-purple-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Form Section */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-6">{currentSectionData.title}</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentSectionData.fields.map(field => (
            <div key={field.id} className="space-y-2">
              <label htmlFor={field.id} className="block text-sm font-medium text-gray-700">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              
              {renderField(field)}
              
              {/* Field Errors */}
              {validation.errors.filter(e => e.field === field.id).map((error, index) => (
                <p key={index} className="text-sm text-red-600">{error.message}</p>
              ))}
              
              {/* Field Warnings */}
              {validation.warnings.filter(w => w.field === field.id).map((warning, index) => (
                <p key={index} className={`text-sm ${
                  warning.severity === 'high' ? 'text-red-600 font-medium' : 'text-yellow-600'
                }`}>
                  {warning.message}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentSection(Math.max(0, currentSection - 1))}
          disabled={currentSection === 0}
          className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>

        {currentSection < formTemplate.sections.length - 1 ? (
          <button
            onClick={() => setCurrentSection(currentSection + 1)}
            className="px-6 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
          >
            Next
          </button>
        ) : (
          <button
            onClick={submitIntake}
            disabled={!validation.valid || isSubmitting}
            className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Processing...' : 'Complete Intake'}
          </button>
        )}
      </div>

      {/* AI Features Info */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-800 mb-2">AI-Powered Features Active:</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Smart Suggestions</span>
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Real-time Validation</span>
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Urgency Assessment</span>
          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded">Automatic Workflow Triggers</span>
        </div>
      </div>
    </div>
  );
};

export default PatientIntake;