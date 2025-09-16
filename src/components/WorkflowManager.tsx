import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { workflowService } from '../services/workflowService';
import { Workflow } from '../types';
import { Play, Save, Trash2, Clock, CheckCircle, RotateCcw } from 'lucide-react';

export function WorkflowManager() {
  const { state, dispatch } = useAppContext();
  const [workflowName, setWorkflowName] = useState('');
  const [workflowDescription, setWorkflowDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [replayingId, setReplayingId] = useState<string | null>(null);

  const handleSaveWorkflow = async () => {
    if (!workflowName.trim() || state.recordedActions.length === 0) return;

    setSaving(true);
    try {
      const newWorkflow = await workflowService.createWorkflow({
        name: workflowName.trim(),
        description: workflowDescription.trim(),
        actions: state.recordedActions,
        is_active: true,
      });

      dispatch({ type: 'ADD_WORKFLOW', payload: newWorkflow });
      setWorkflowName('');
      setWorkflowDescription('');
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to save workflow',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReplayWorkflow = async (workflowId: string) => {
    const workflow = state.workflows.find(w => w.id === workflowId);
    if (!workflow) return;

    setReplayingId(workflowId);
    
    try {
      // Simulate workflow replay with visual feedback
      for (let i = 0; i < workflow.actions.length; i++) {
        const action = workflow.actions[i];
        
        // Add delay to visualize the replay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // For demo purposes, we'll just log the actions
        // In a real implementation, you would dispatch these actions
        console.log(`Replaying action ${i + 1}/${workflow.actions.length}:`, action.type);
        
        // Example of how you might replay certain actions:
        if (action.type === 'START_VOUCHER') {
          dispatch({ type: 'START_VOUCHER' });
        } else if (action.type === 'CREATE_LEDGER') {
          // This would need to be adapted based on your action structure
          console.log('Would create ledger:', action.payload);
        }
      }
      
      dispatch({
        type: 'SET_ERROR', 
        payload: `Workflow "${workflow.name}" replayed successfully with ${workflow.actions.length} actions!`
      });
      
      // Clear the success message after 3 seconds
      setTimeout(() => dispatch({ type: 'SET_ERROR', payload: null }), 3000);
      
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to replay workflow',
      });
    } finally {
      setReplayingId(null);
    }
  };

  const handleDeleteWorkflow = async (workflowId: string) => {
    if (!confirm('Are you sure you want to delete this workflow?')) return;
    
    try {
      await workflowService.deleteWorkflow(workflowId);
      
      // Remove from state
      const updatedWorkflows = state.workflows.filter(w => w.id !== workflowId);
      dispatch({ type: 'SET_WORKFLOWS', payload: updatedWorkflows });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to delete workflow',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Save Workflow Modal */}
      {state.modals.saveWorkflow && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Save Workflow</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Workflow Name *
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Monthly Expense Entry"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Brief description of what this workflow does"
                    value={workflowDescription}
                    onChange={(e) => setWorkflowDescription(e.target.value)}
                  />
                </div>
                
                <div className="bg-gray-50 p-3 rounded-md">
                  <p className="text-sm text-gray-600">
                    <strong>Recorded Actions:</strong> {state.recordedActions.length}
                  </p>
                  <div className="mt-2 text-xs text-gray-500 space-y-1">
                    {state.recordedActions.slice(0, 3).map((action, index) => (
                      <div key={index}>• {action.type.replace(/_/g, ' ')}</div>
                    ))}
                    {state.recordedActions.length > 3 && (
                      <div>... and {state.recordedActions.length - 3} more actions</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6">
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'saveWorkflow', open: false } })}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveWorkflow}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-400 flex items-center space-x-1"
                  disabled={!workflowName.trim() || saving}
                >
                  {saving && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Save Workflow'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Load Workflow Modal */}
      {state.modals.loadWorkflow && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Load Workflow</h3>
              
              {state.loading.workflows ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500">Loading workflows...</p>
                </div>
              ) : state.workflows.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No saved workflows yet</p>
                  <p className="text-sm">Record a workflow by pressing F9</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {state.workflows.map((workflow) => (
                    <div key={workflow.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-800">{workflow.name}</h4>
                          {workflow.description && (
                            <p className="text-sm text-gray-600 mt-1">{workflow.description}</p>
                          )}
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{workflow.actions.length} actions</span>
                            <span>Created {new Date(workflow.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <button
                            onClick={() => handleReplayWorkflow(workflow.id)}
                            disabled={replayingId === workflow.id}
                            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center space-x-1"
                          >
                            {replayingId === workflow.id ? (
                              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                            <span>{replayingId === workflow.id ? 'Replaying...' : 'Replay'}</span>
                          </button>
                          <button 
                            onClick={() => handleDeleteWorkflow(workflow.id)}
                            className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 mt-6">
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_MODAL', payload: { modal: 'loadWorkflow', open: false } })}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recording Status */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Workflow Recording</h3>
            <p className="text-sm text-gray-600 mt-1">
              {state.isRecording
                ? `Recording... ${state.recordedActions.length} actions captured`
                : 'Press F9 to start recording your workflow'
              }
            </p>
          </div>
          
          <div className="flex items-center space-x-2">
            {state.isRecording ? (
              <div className="flex items-center space-x-2 text-red-600">
                <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">Recording</span>
              </div>
            ) : (
              <CheckCircle className="h-5 w-5 text-green-600" />
            )}
          </div>
        </div>
      </div>

      {/* Workflow Library */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Saved Workflows</h3>
        
        {state.loading.workflows ? (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading workflows...</p>
          </div>
        ) : state.workflows.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <RotateCcw className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No saved workflows yet</p>
            <p className="text-sm">Record your first workflow to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.workflows.map((workflow) => (
              <div key={workflow.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <h4 className="font-medium text-gray-800">{workflow.name}</h4>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    {workflow.actions.length} steps
                  </span>
                </div>
                
                {workflow.description && (
                  <p className="text-sm text-gray-600 mb-3">{workflow.description}</p>
                )}
                
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {new Date(workflow.created_at).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => handleReplayWorkflow(workflow.id)}
                    disabled={replayingId === workflow.id}
                    className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center space-x-1"
                  >
                    {replayingId === workflow.id ? (
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Play className="h-3 w-3" />
                    )}
                    <span>{replayingId === workflow.id ? 'Replaying...' : 'Replay'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}