import React, { useState } from 'react';
import { useKeyboard } from '../hooks/useKeyboard';
import { useAppContext } from '../context/AppContext';
import { Keyboard, ChevronDown, ChevronUp } from 'lucide-react';

export function KeyboardShortcuts() {
  const [isExpanded, setIsExpanded] = useState(false);
  const { shortcuts } = useKeyboard();
  const { state } = useAppContext();

  const formatShortcut = (shortcut: any) => {
    const keys = [];
    if (shortcut.ctrlKey) keys.push('Ctrl');
    if (shortcut.altKey) keys.push('Alt');
    if (shortcut.shiftKey) keys.push('Shift');
    keys.push(shortcut.key.toUpperCase());
    return keys.join(' + ');
  };

  const contextShortcuts = shortcuts.filter(s => !s.context || s.context === state.activeContext);
  const globalShortcuts = shortcuts.filter(s => !s.context);

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <div className={`bg-white rounded-lg shadow-lg border transition-all duration-200 ${
        isExpanded ? 'w-80' : 'w-12'
      }`}>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-3 flex items-center justify-between hover:bg-gray-50 rounded-lg transition-colors"
        >
          <div className="flex items-center space-x-2">
            <Keyboard className="h-5 w-5 text-gray-600" />
            {isExpanded && (
              <span className="text-sm font-medium text-gray-700">Keyboard Shortcuts</span>
            )}
          </div>
          {isExpanded && (
            <div className="text-gray-400">
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </div>
          )}
        </button>

        {isExpanded && (
          <div className="p-3 border-t max-h-96 overflow-y-auto">
            {state.activeContext && (
              <>
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  {state.activeContext} Context
                </div>
                <div className="space-y-1 mb-4">
                  {contextShortcuts.map((shortcut, index) => (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">{shortcut.description}</span>
                      <code className="bg-gray-100 px-2 py-1 rounded text-gray-800 font-mono">
                        {formatShortcut(shortcut)}
                      </code>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              Global Shortcuts
            </div>
            <div className="space-y-1">
              {globalShortcuts.map((shortcut, index) => (
                <div key={index} className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">{shortcut.description}</span>
                  <code className="bg-gray-100 px-2 py-1 rounded text-gray-800 font-mono">
                    {formatShortcut(shortcut)}
                  </code>
                </div>
              ))}
            </div>

            {state.isRecording && (
              <div className="mt-4 p-2 bg-red-50 border border-red-200 rounded">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-red-700 font-medium">
                    Recording Workflow - Press F9 to stop
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}