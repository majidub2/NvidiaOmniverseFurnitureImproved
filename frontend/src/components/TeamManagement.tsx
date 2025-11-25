import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { RecommendationItem, TeamMember, ActionPlan } from '../types';

const API_BASE = 'http://localhost:5000/api';

const TeamManagement: React.FC = () => {
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [memberTasks, setMemberTasks] = useState<RecommendationItem[]>([]);
  const [actionPlan, setActionPlan] = useState<ActionPlan | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Manual task creation state
  const [showManualTask, setShowManualTask] = useState<boolean>(false);
  const [manualTaskAction, setManualTaskAction] = useState<string>('');
  const [manualTaskReason, setManualTaskReason] = useState<string>('');
  const [manualTaskPriority, setManualTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    fetchRecommendations();
    fetchTeamMembers();
  }, []);

  const fetchRecommendations = async (): Promise<void> => {
    try {
      setError(null);
      const response = await axios.get<{ recommendations: RecommendationItem[] }>(`${API_BASE}/recommendations`);
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      setError('Failed to load recommendations');
    }
  };

  const fetchTeamMembers = async (): Promise<void> => {
    try {
      const response = await axios.get<{ team_members: { [key: string]: Omit<TeamMember, 'id'> } }>(`${API_BASE}/team/members`);
      const membersObj = response.data.team_members || {};
      const membersArray: TeamMember[] = Object.entries(membersObj).map(([id, data]) => ({
        id,
        ...data
      }));
      setTeamMembers(membersArray);
    } catch (error) {
      console.error('Error fetching team members:', error);
      setTeamMembers([]);
    }
  };

  const assignTask = async (recId: string, memberId: string): Promise<void> => {
    try {
      await axios.post(`${API_BASE}/recommendations/assign`, {
        insight_id: recId,
        team_member: memberId
      });
      await fetchRecommendations();
      await fetchTeamMembers();
      alert('Task assigned successfully!');
    } catch (error) {
      console.error('Error assigning task:', error);
      alert('Failed to assign task');
    }
  };

  const updateStatus = async (recId: string, newStatus: RecommendationItem['status']): Promise<void> => {
    try {
      await axios.put(`${API_BASE}/recommendations/${recId}/status`, {
        status: newStatus
      });
      fetchRecommendations();
      fetchTeamMembers();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const fetchMemberTasks = async (memberId: string): Promise<void> => {
    setSelectedMember(memberId);
    try {
      const response = await axios.get<{ tasks: RecommendationItem[] }>(`${API_BASE}/team/${memberId}/tasks`);
      setMemberTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Error fetching member tasks:', error);
      setMemberTasks([]);
    }
  };

  const generateActionPlan = async (rec: RecommendationItem): Promise<void> => {
    setLoading(true);
    try {
      const response = await axios.post<{ action_plan: ActionPlan }>(`${API_BASE}/team/action-plan`, {
        recommendation: rec
      });
      setActionPlan(response.data.action_plan);
    } catch (error) {
      console.error('Error generating action plan:', error);
      alert('Failed to generate action plan');
    }
    setLoading(false);
  };

  const createManualTask = async (): Promise<void> => {
    if (!manualTaskAction.trim() || !manualTaskReason.trim()) {
      alert('Please fill in both action and reason');
      return;
    }

    try {
      await axios.post(`${API_BASE}/recommendations/create`, {
        action: manualTaskAction,
        reason: manualTaskReason,
        priority: manualTaskPriority,
        product_code: null
      });
      
      setManualTaskAction('');
      setManualTaskReason('');
      setManualTaskPriority('medium');
      setShowManualTask(false);
      
      await fetchRecommendations();
      alert('Task created successfully!');
    } catch (error) {
      console.error('Error creating task:', error);
      alert('Failed to create task');
    }
  };

  const downloadActionPlan = (): void => {
    if (!actionPlan) return;
    
    const content = `ACTION PLAN\n\n` +
      `STEPS:\n${actionPlan.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n` +
      `TOOLS NEEDED:\n${actionPlan.tools_needed.join(', ')}\n\n` +
      `SAFETY NOTES:\n${actionPlan.safety_notes.join('\n')}\n\n` +
      `ESTIMATED TIME: ${actionPlan.estimated_time}`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'action_plan.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'completed': return '#10b981';
      case 'in_progress': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  return (
    <div className="team-management-container">
      <div className="team-header">
        <h2 className="section-title">Team Management</h2>
        <button 
          className="action-btn primary"
          onClick={() => setShowManualTask(true)}
        >
          + Create Task Manually
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Team Performance Cards */}
      <div className="team-performance-section">
        <h3>Team Members</h3>
        <div className="team-cards-grid-modern">
          {teamMembers.map(member => (
            <div key={member.id} className="team-member-card-modern">
              <div className="member-avatar">
                {member.name.charAt(0)}
              </div>
              <div className="member-info">
                <h4>{member.name}</h4>
                <span className="member-role-badge">{member.role}</span>
                <div className="member-stats-row">
                  <div className="stat">
                    <span className="stat-number">{member.tasks_completed}</span>
                    <span className="stat-label">Completed</span>
                  </div>
                  <div className="stat">
                    <span className="stat-number">{member.tasks_total}</span>
                    <span className="stat-label">Total</span>
                  </div>
                  <div className="stat">
                    <span className="stat-number">{member.success_rate}%</span>
                    <span className="stat-label">Success</span>
                  </div>
                </div>
                <button 
                  className="view-tasks-btn"
                  onClick={() => fetchMemberTasks(member.id)}
                >
                  View Tasks
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Tasks */}
      <div className="tasks-section-modern">
        <h3>Active Tasks</h3>
        
        {recommendations.length === 0 ? (
          <div className="empty-state">
            <p>No tasks yet. Create tasks manually or generate insights from Analytics.</p>
          </div>
        ) : (
          <div className="tasks-grid-modern">
            {recommendations.map(rec => (
              <div key={rec.id} className="task-card-modern">
                <div className="task-card-header">
                  <div className="task-title-row">
                    <h4>{rec.action}</h4>
                    <span 
                      className="priority-badge-modern" 
                      style={{ backgroundColor: getPriorityColor(rec.priority) }}
                    >
                      {rec.priority}
                    </span>
                  </div>
                  {rec.product_code && (
                    <span className="product-code-tag">{rec.product_code}</span>
                  )}
                </div>
                
                <p className="task-reason">{rec.reason}</p>
                
                <div className="task-card-footer">
                  {!rec.assigned_to ? (
                    <div className="assign-section">
                      <label className="assign-label">Assign to:</label>
                      <select 
                        className="assign-select-modern"
                        onChange={(e) => assignTask(rec.id, e.target.value)} 
                        defaultValue=""
                      >
                        <option value="" disabled>Select member...</option>
                        {teamMembers.map(member => (
                          <option key={member.id} value={member.id}>{member.name}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="assigned-section">
                      <div className="assigned-info-modern">
                        <span className="assigned-label">Assigned to:</span>
                        <span className="assigned-name">{teamMembers.find(m => m.id === rec.assigned_to)?.name}</span>
                      </div>
                      <select 
                        className="status-select-modern"
                        value={rec.status} 
                        onChange={(e) => updateStatus(rec.id, e.target.value as RecommendationItem['status'])}
                        style={{ borderColor: getStatusColor(rec.status) }}
                      >
                        <option value="pending">Not Started</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <button 
                        className="action-plan-btn"
                        onClick={() => generateActionPlan(rec)}
                        disabled={loading}
                      >
                        {loading ? 'Generating...' : 'Action Plan'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Task Creation Modal */}
      {showManualTask && (
        <div className="modal-overlay" onClick={() => setShowManualTask(false)}>
          <div className="modal-content-modern" onClick={(e) => e.stopPropagation()}>
            <h3>Create New Task</h3>
            
            <div className="form-group">
              <label>Task Action *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Move leather sofa to front window display"
                value={manualTaskAction}
                onChange={(e) => setManualTaskAction(e.target.value)}
              />
            </div>
            
            <div className="form-group">
              <label>Reason / Details *</label>
              <textarea
                className="form-textarea"
                placeholder="Explain why this task is important..."
                rows={3}
                value={manualTaskReason}
                onChange={(e) => setManualTaskReason(e.target.value)}
              />
            </div>
            
            <div className="form-group">
              <label>Priority</label>
              <select 
                className="form-select"
                value={manualTaskPriority}
                onChange={(e) => setManualTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            
            <div className="modal-actions">
              <button className="action-btn secondary" onClick={() => setShowManualTask(false)}>
                Cancel
              </button>
              <button className="action-btn primary" onClick={createManualTask}>
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Tasks Modal */}
      {selectedMember && (
        <div className="modal-overlay" onClick={() => setSelectedMember(null)}>
          <div className="modal-content-modern" onClick={(e) => e.stopPropagation()}>
            <h3>Tasks for {teamMembers.find(m => m.id === selectedMember)?.name}</h3>
            
            {memberTasks.length > 0 ? (
              <div className="member-tasks-list">
                {memberTasks.map(task => (
                  <div key={task.id} className="member-task-item">
                    <div className="task-item-header">
                      <h4>{task.action}</h4>
                      <span 
                        className="status-badge-modern"
                        style={{ backgroundColor: getStatusColor(task.status) }}
                      >
                        {task.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p>{task.reason}</p>
                    {task.product_code && (
                      <span className="product-code-tag">{task.product_code}</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state-modal">
                <p>No tasks assigned yet</p>
              </div>
            )}
            
            <button className="action-btn" onClick={() => setSelectedMember(null)}>Close</button>
          </div>
        </div>
      )}

      {/* Action Plan Modal */}
      {actionPlan && (
        <div className="modal-overlay" onClick={() => setActionPlan(null)}>
          <div className="modal-content-modern large" onClick={(e) => e.stopPropagation()}>
            <h3>Detailed Action Plan</h3>
            
            <div className="action-plan-content">
              <div className="plan-section">
                <h4>Steps to Complete</h4>
                <ol className="plan-steps">
                  {actionPlan.steps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              
              <div className="plan-section">
                <h4>Required Tools</h4>
                <ul className="plan-list">
                  {actionPlan.tools_needed.map((tool, i) => (
                    <li key={i}>{tool}</li>
                  ))}
                </ul>
              </div>
              
              <div className="plan-section">
                <h4>Safety Considerations</h4>
                <ul className="plan-list">
                  {actionPlan.safety_notes.map((note, i) => (
                    <li key={i}>{note}</li>
                  ))}
                </ul>
              </div>
              
              <div className="plan-section">
                <h4>Estimated Time</h4>
                <p className="time-estimate">{actionPlan.estimated_time}</p>
              </div>
            </div>
            
            <div className="modal-actions">
              <button className="action-btn secondary" onClick={() => setActionPlan(null)}>
                Close
              </button>
              <button className="action-btn primary" onClick={downloadActionPlan}>
                Download Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;
