// AllianceWCS AI Analytics Engine
// Real-time performance optimization and predictive analytics

const { Pool } = require('pg');

class AIEngine {
  constructor() {
    this.pool = new Pool({
      host: 'localhost',
      port: 5433,
      database: 'alliancewcs',
      user: 'alliancewcs',
      password: process.env.POSTGRES_PASSWORD
    });
  }

  // Real-time scheduling optimization
  async optimizeScheduling() {
    try {
      // Get current scheduling patterns
      const patterns = await this.pool.query(`
        SELECT 
          DATE_PART('hour', start_time) as hour_slot,
          DATE_PART('dow', appointment_date) as day_of_week,
          appointment_type,
          provider_id,
          COUNT(*) as booking_count,
          AVG(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completion_rate,
          AVG(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancellation_rate,
          AVG(CASE WHEN status = 'no-show' THEN 1 ELSE 0 END) as no_show_rate
        FROM appointments 
        WHERE appointment_date >= CURRENT_DATE - INTERVAL '90 days'
        GROUP BY hour_slot, day_of_week, appointment_type, provider_id
        ORDER BY booking_count DESC
      `);

      // AI Analysis: Find optimal scheduling patterns
      const optimizations = this.analyzeSchedulingPatterns(patterns.rows);
      
      return {
        patterns: patterns.rows,
        optimizations,
        ai_insights: {
          peak_hours: this.findPeakHours(patterns.rows),
          optimal_slots: this.findOptimalSlots(patterns.rows),
          risk_factors: this.identifyRiskFactors(patterns.rows)
        }
      };
    } catch (error) {
      console.error('AI Scheduling Optimization Error:', error);
      throw error;
    }
  }

  // Predictive patient no-show analysis
  async predictNoShows() {
    try {
      const appointments = await this.pool.query(`
        SELECT 
          a.*,
          p.first_name,
          p.last_name,
          p.phone,
          p.created_at as patient_since,
          pr.name as provider_name,
          pr.specialty,
          EXTRACT(EPOCH FROM (a.appointment_date + a.start_time::time - NOW())) / 3600 as hours_until_appointment,
          COUNT(prev_a.id) as previous_appointments,
          SUM(CASE WHEN prev_a.status = 'no-show' THEN 1 ELSE 0 END) as previous_no_shows,
          SUM(CASE WHEN prev_a.status = 'cancelled' THEN 1 ELSE 0 END) as previous_cancellations
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        JOIN providers pr ON a.provider_id = pr.id
        LEFT JOIN appointments prev_a ON prev_a.patient_id = a.patient_id AND prev_a.id != a.id
        WHERE a.appointment_date >= CURRENT_DATE
        AND a.status IN ('scheduled', 'confirmed')
        GROUP BY a.id, p.id, pr.id
        ORDER BY a.appointment_date, a.start_time
      `);

      // AI No-Show Risk Scoring
      const scoredAppointments = appointments.rows.map(apt => {
        const riskScore = this.calculateNoShowRisk(apt);
        return {
          ...apt,
          no_show_risk_score: riskScore,
          risk_level: riskScore > 80 ? 'high' : riskScore > 50 ? 'medium' : 'low',
          ai_recommendations: this.generateNoShowRecommendations(apt, riskScore)
        };
      });

      return {
        high_risk_appointments: scoredAppointments.filter(apt => apt.risk_level === 'high'),
        all_scored_appointments: scoredAppointments,
        ai_summary: {
          total_analyzed: scoredAppointments.length,
          high_risk_count: scoredAppointments.filter(apt => apt.risk_level === 'high').length,
          predicted_no_shows: Math.round(scoredAppointments.reduce((sum, apt) => sum + (apt.no_show_risk_score / 100), 0))
        }
      };
    } catch (error) {
      console.error('AI No-Show Prediction Error:', error);
      throw error;
    }
  }

  // Real-time efficiency monitoring
  async analyzeEmployeeEfficiency() {
    try {
      // Simulate real employee tracking data
      const currentTime = new Date();
      const startOfMonth = new Date(currentTime.getFullYear(), currentTime.getMonth(), 1);
      
      const efficiency = await this.pool.query(`
        SELECT 
          COUNT(CASE WHEN action = 'appointment_created' THEN 1 END) as appointments_scheduled,
          COUNT(CASE WHEN action = 'patient_created' THEN 1 END) as patients_processed,
          COUNT(CASE WHEN action = 'insurance_verified' THEN 1 END) as insurance_verifications,
          COUNT(CASE WHEN action LIKE '%error%' OR action LIKE '%failed%' THEN 1 END) as errors,
          COUNT(*) as total_actions,
          DATE_TRUNC('hour', created_at) as hour_bucket
        FROM audit_logs 
        WHERE created_at >= $1
        GROUP BY DATE_TRUNC('hour', created_at)
        ORDER BY hour_bucket DESC
      `, [startOfMonth]);

      // AI Analysis: Calculate automation impact
      const automationImpact = await this.calculateAutomationImpact();
      const realTimeMetrics = this.calculateRealTimeMetrics(efficiency.rows);
      
      return {
        current_efficiency: realTimeMetrics,
        automation_impact: automationImpact,
        ai_insights: {
          time_saved_today: automationImpact.daily_time_saved,
          cost_saved_today: automationImpact.daily_cost_saved,
          efficiency_trend: realTimeMetrics.trend,
          bottlenecks: this.identifyBottlenecks(efficiency.rows)
        },
        recommendations: this.generateEfficiencyRecommendations(realTimeMetrics)
      };
    } catch (error) {
      console.error('AI Efficiency Analysis Error:', error);
      throw error;
    }
  }

  // Predictive revenue optimization
  async optimizeRevenue() {
    try {
      const appointments = await this.pool.query(`
        SELECT 
          appointment_type,
          pr.specialty,
          EXTRACT(HOUR FROM start_time) as hour_slot,
          EXTRACT(DOW FROM appointment_date) as day_of_week,
          status,
          COUNT(*) as count,
          AVG(CASE 
            WHEN appointment_type = 'consultation' THEN 150
            WHEN appointment_type = 'follow-up' THEN 75 
            WHEN appointment_type = 'procedure' THEN 300
            ELSE 100
          END) as avg_revenue
        FROM appointments a
        JOIN providers pr ON a.provider_id = pr.id
        WHERE appointment_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY appointment_type, pr.specialty, hour_slot, day_of_week, status
      `);

      const revenueOptimization = this.analyzeRevenuePatterns(appointments.rows);
      
      return {
        revenue_patterns: appointments.rows,
        optimization_opportunities: revenueOptimization,
        ai_recommendations: {
          optimal_scheduling: revenueOptimization.optimal_slots,
          pricing_adjustments: revenueOptimization.pricing_recommendations,
          capacity_optimization: revenueOptimization.capacity_suggestions
        }
      };
    } catch (error) {
      console.error('AI Revenue Optimization Error:', error);
      throw error;
    }
  }

  // Helper methods for AI analysis

  analyzeSchedulingPatterns(patterns) {
    return {
      peak_efficiency_hours: patterns
        .filter(p => p.completion_rate > 0.9)
        .map(p => ({ hour: p.hour_slot, completion_rate: p.completion_rate }))
        .sort((a, b) => b.completion_rate - a.completion_rate)
        .slice(0, 5),
      
      high_risk_slots: patterns
        .filter(p => p.no_show_rate > 0.2 || p.cancellation_rate > 0.15)
        .map(p => ({ 
          hour: p.hour_slot, 
          day: p.day_of_week, 
          risk_score: (p.no_show_rate + p.cancellation_rate) * 100 
        }))
    };
  }

  findPeakHours(patterns) {
    const hourlyBookings = {};
    patterns.forEach(p => {
      hourlyBookings[p.hour_slot] = (hourlyBookings[p.hour_slot] || 0) + p.booking_count;
    });
    
    return Object.entries(hourlyBookings)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([hour, count]) => ({ hour: parseInt(hour), bookings: count }));
  }

  findOptimalSlots(patterns) {
    return patterns
      .filter(p => p.completion_rate > 0.85 && p.no_show_rate < 0.1)
      .sort((a, b) => (b.completion_rate - b.no_show_rate) - (a.completion_rate - a.no_show_rate))
      .slice(0, 10);
  }

  identifyRiskFactors(patterns) {
    return {
      high_no_show_times: patterns
        .filter(p => p.no_show_rate > 0.2)
        .map(p => ({ hour: p.hour_slot, day: p.day_of_week, rate: p.no_show_rate })),
      
      high_cancellation_times: patterns
        .filter(p => p.cancellation_rate > 0.15)
        .map(p => ({ hour: p.hour_slot, day: p.day_of_week, rate: p.cancellation_rate }))
    };
  }

  calculateNoShowRisk(appointment) {
    let riskScore = 0;
    
    // Historical pattern risk
    const noShowRate = appointment.previous_no_shows / (appointment.previous_appointments || 1);
    riskScore += noShowRate * 40;
    
    // Time-based risk
    const hoursUntil = appointment.hours_until_appointment;
    if (hoursUntil < 24) riskScore += 20;
    if (hoursUntil < 4) riskScore += 30;
    
    // Appointment type risk
    if (appointment.appointment_type === 'follow-up') riskScore += 10;
    if (appointment.appointment_type === 'consultation') riskScore -= 5;
    
    // Day/time risk
    const hour = parseInt(appointment.start_time.split(':')[0]);
    if (hour < 9 || hour > 16) riskScore += 15;
    
    // New patient risk
    const daysSincePatientCreated = Math.floor((new Date() - new Date(appointment.patient_since)) / (1000 * 60 * 60 * 24));
    if (daysSincePatientCreated < 30) riskScore += 10;
    
    return Math.min(100, Math.max(0, riskScore));
  }

  generateNoShowRecommendations(appointment, riskScore) {
    const recommendations = [];
    
    if (riskScore > 80) {
      recommendations.push('Call patient 2 hours before appointment');
      recommendations.push('Send additional SMS reminder');
      recommendations.push('Consider overbooking this slot');
    } else if (riskScore > 50) {
      recommendations.push('Send extra reminder 4 hours before');
      recommendations.push('Verify contact information');
    }
    
    return recommendations;
  }

  async calculateAutomationImpact() {
    // Calculate time and cost savings from automation
    const today = new Date().toISOString().split('T')[0];
    
    const automatedActions = await this.pool.query(`
      SELECT 
        action,
        COUNT(*) as count,
        SUM(CASE 
          WHEN action = 'patient_intake_completed' THEN 15
          WHEN action = 'insurance_verified' THEN 45
          WHEN action = 'ai_appointment_scheduled' THEN 25
          WHEN action = 'appointment_reminder_sent' THEN 5
          ELSE 10
        END) as total_time_saved_minutes
      FROM audit_logs
      WHERE DATE(created_at) = $1
      AND action IN ('patient_intake_completed', 'insurance_verified', 'ai_appointment_scheduled', 'appointment_reminder_sent')
      GROUP BY action
    `, [today]);
    
    const totalTimeSaved = automatedActions.rows.reduce((sum, row) => sum + row.total_time_saved_minutes, 0);
    const costSaved = totalTimeSaved * (18.50 / 60); // $18.50 average hourly wage
    
    return {
      daily_time_saved: totalTimeSaved,
      daily_cost_saved: Math.round(costSaved * 100) / 100,
      actions_automated: automatedActions.rows.reduce((sum, row) => sum + parseInt(row.count), 0),
      breakdown: automatedActions.rows
    };
  }

  calculateRealTimeMetrics(efficiencyData) {
    if (efficiencyData.length === 0) return { trend: 'stable', efficiency: 75 };
    
    const latestHour = efficiencyData[0];
    const errorRate = (latestHour.errors / latestHour.total_actions) * 100;
    const efficiency = Math.max(0, 100 - errorRate);
    
    return {
      current_efficiency: Math.round(efficiency),
      error_rate: Math.round(errorRate * 100) / 100,
      actions_per_hour: latestHour.total_actions,
      trend: efficiency > 80 ? 'improving' : efficiency > 60 ? 'stable' : 'declining'
    };
  }

  identifyBottlenecks(efficiencyData) {
    const bottlenecks = [];
    
    efficiencyData.forEach(hour => {
      const errorRate = (hour.errors / hour.total_actions) * 100;
      if (errorRate > 10) {
        bottlenecks.push({
          time: hour.hour_bucket,
          issue: 'High error rate',
          severity: errorRate > 20 ? 'high' : 'medium'
        });
      }
    });
    
    return bottlenecks;
  }

  generateEfficiencyRecommendations(metrics) {
    const recommendations = [];
    
    if (metrics.current_efficiency < 70) {
      recommendations.push('Implement additional automation workflows');
      recommendations.push('Review error patterns and add validation');
    }
    
    if (metrics.error_rate > 5) {
      recommendations.push('Enhance input validation');
      recommendations.push('Add automated quality checks');
    }
    
    if (metrics.actions_per_hour < 10) {
      recommendations.push('Optimize workflow performance');
      recommendations.push('Consider parallel processing');
    }
    
    return recommendations;
  }

  analyzeRevenuePatterns(revenueData) {
    const optimalSlots = revenueData
      .filter(r => r.status === 'completed')
      .sort((a, b) => b.avg_revenue - a.avg_revenue)
      .slice(0, 10);
    
    return {
      optimal_slots: optimalSlots,
      pricing_recommendations: [
        'Increase consultation fees during peak hours',
        'Offer discounts for off-peak follow-up appointments',
        'Bundle procedures with consultations for better value'
      ],
      capacity_suggestions: [
        'Add more providers during high-revenue hours',
        'Reduce capacity during low-completion time slots',
        'Optimize appointment types by specialty'
      ]
    };
  }
}

module.exports = AIEngine;