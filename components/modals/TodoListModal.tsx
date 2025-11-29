import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import eventService from '../../services/eventService';

interface TodoItem {
  _id?: string;
  id?: string;
  description: string;
  completed: boolean;
  priority?: 'low' | 'medium' | 'high';
  assignedTo?: any;
  dueDate?: string;
}

interface TodoListModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  todos: TodoItem[];
  onTodosUpdate: () => void;
}

interface PendingChange {
  todoId: string;
  updates: {
    description?: string;
    completed?: boolean;
    priority?: 'low' | 'medium' | 'high';
  };
}

export default function TodoListModal({ visible, onClose, eventId, todos: initialTodos, onTodosUpdate }: TodoListModalProps) {
  const [todos, setTodos] = useState<TodoItem[]>(initialTodos);
  const [newTodoText, setNewTodoText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Track pending changes to be sent on "Done"
  const pendingChanges = useRef<Map<string, PendingChange>>(new Map());
  const todosToDelete = useRef<Set<string>>(new Set());
  const todosToAdd = useRef<TodoItem[]>([]);

  useEffect(() => {
    setTodos(initialTodos);
    // Reset pending changes when modal is opened with fresh data
    if (visible) {
      pendingChanges.current.clear();
      todosToDelete.current.clear();
      todosToAdd.current = [];
      setHasUnsavedChanges(false);
    }
  }, [initialTodos, visible]);

  const trackChange = (todoId: string, updates: Partial<TodoItem>) => {
    const existing = pendingChanges.current.get(todoId);
    if (existing) {
      // Merge updates
      pendingChanges.current.set(todoId, {
        todoId,
        updates: { ...existing.updates, ...updates }
      });
    } else {
      pendingChanges.current.set(todoId, { todoId, updates });
    }
    setHasUnsavedChanges(true);
  };

  const handleToggleTodo = (todoId: string, currentCompleted: boolean) => {
    // Update UI immediately
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo._id === todoId ? { ...todo, completed: !currentCompleted } : todo
      )
    );

    // Track the change for batch update
    trackChange(todoId, { completed: !currentCompleted });
  };

  const handleAddTodo = () => {
    if (!newTodoText.trim()) {
      Alert.alert('Error', 'Please enter a task description');
      return;
    }

    const newTodo: TodoItem = {
      _id: `temp_${Date.now()}`, // Temporary ID
      description: newTodoText.trim(),
      completed: false,
      priority: 'medium',
    };

    // Add to local state immediately
    setTodos(prevTodos => [...prevTodos, newTodo]);

    // Track for batch creation
    todosToAdd.current.push(newTodo);
    setNewTodoText('');
    setHasUnsavedChanges(true);
  };

  const handleDeleteTodo = (todoId: string) => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Remove from local state immediately
            setTodos(prevTodos => prevTodos.filter(todo => todo._id !== todoId));

            // Track for batch deletion (only if not a temp ID)
            if (!todoId.startsWith('temp_')) {
              todosToDelete.current.add(todoId);
              // Remove from pending changes if it was being updated
              pendingChanges.current.delete(todoId);
            } else {
              // If it's a temp todo, just remove from todosToAdd
              todosToAdd.current = todosToAdd.current.filter(todo => todo._id !== todoId);
            }
            setHasUnsavedChanges(true);
          }
        }
      ]
    );
  };

  const handleUpdatePriority = (todoId: string, priority: 'low' | 'medium' | 'high') => {
    // Update UI immediately
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo._id === todoId ? { ...todo, priority } : todo
      )
    );

    // Track the change for batch update
    trackChange(todoId, { priority });
  };

  const handleUpdateDescription = (todoId: string, description: string) => {
    if (!description.trim()) {
      Alert.alert('Error', 'Task description cannot be empty');
      setEditingTodoId(null);
      return;
    }

    // Update UI immediately
    setTodos(prevTodos =>
      prevTodos.map(todo =>
        todo._id === todoId ? { ...todo, description: description.trim() } : todo
      )
    );

    // Track the change for batch update
    trackChange(todoId, { description: description.trim() });
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      console.log('💾 Saving todo changes...', {
        deletions: todosToDelete.current.size,
        additions: todosToAdd.current.length,
        updates: pendingChanges.current.size
      });

      // Process deletions
      for (const todoId of todosToDelete.current) {
        console.log('🗑️ Deleting todo:', todoId);
        await eventService.deleteTodo(eventId, todoId);
      }

      // Process additions
      for (const todo of todosToAdd.current) {
        console.log('➕ Adding todo:', todo.description);
        await eventService.addTodo(eventId, {
          description: todo.description,
          completed: todo.completed,
          priority: todo.priority,
        });
      }

      // Process updates
      for (const [todoId, change] of pendingChanges.current) {
        console.log('✏️ Updating todo:', todoId, change.updates);
        await eventService.updateTodo(eventId, todoId, change.updates);
      }

      console.log('✅ All changes saved, refreshing todo list...');

      // Clear all pending changes
      pendingChanges.current.clear();
      todosToDelete.current.clear();
      todosToAdd.current = [];
      setHasUnsavedChanges(false);

      // Close modal first to show loading state on parent
      onClose();

      // Then refresh data from server
      await onTodosUpdate();

      console.log('✅ Todo list refreshed');
    } catch (error: any) {
      console.error('❌ Error saving changes:', error);
      Alert.alert('Error', 'Failed to save some changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Are you sure you want to discard them?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              // Reset to initial todos
              setTodos(initialTodos);
              pendingChanges.current.clear();
              todosToDelete.current.clear();
              todosToAdd.current = [];
              setHasUnsavedChanges(false);
              onClose();
            }
          }
        ]
      );
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Manage To-do List</Text>
            <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
              <FontAwesome5 name="times" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Add New Todo */}
          <View style={styles.addTodoSection}>
            <TextInput
              style={styles.addTodoInput}
              placeholder="Add a new task..."
              placeholderTextColor="#71717a"
              value={newTodoText}
              onChangeText={setNewTodoText}
              onSubmitEditing={handleAddTodo}
            />
            <TouchableOpacity
              style={styles.addTodoButton}
              onPress={handleAddTodo}
            >
              <FontAwesome5 name="plus" size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Todo List */}
          <ScrollView style={styles.todoList} showsVerticalScrollIndicator={false}>
            {todos.length === 0 ? (
              <Text style={styles.emptyText}>No tasks yet. Add one above!</Text>
            ) : (
              todos.map((todo, index) => (
                <View key={todo._id || String(index)} style={styles.todoItem}>
                  <TouchableOpacity
                    style={[styles.checkbox, todo.completed && styles.checkboxChecked]}
                    onPress={() => handleToggleTodo(todo._id!, todo.completed)}
                  >
                    {todo.completed && <Text style={styles.checkmark}>✓</Text>}
                  </TouchableOpacity>

                  <View style={styles.todoContent}>
                    {editingTodoId === todo._id ? (
                      <TextInput
                        style={styles.editInput}
                        value={editingText}
                        onChangeText={setEditingText}
                        onBlur={() => {
                          if (editingText.trim() && editingText !== todo.description) {
                            handleUpdateDescription(todo._id!, editingText);
                          }
                          setEditingTodoId(null);
                        }}
                        onSubmitEditing={() => {
                          if (editingText.trim() && editingText !== todo.description) {
                            handleUpdateDescription(todo._id!, editingText);
                          }
                          setEditingTodoId(null);
                        }}
                        autoFocus
                        placeholder="Task description"
                        placeholderTextColor="#71717a"
                      />
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          setEditingTodoId(todo._id!);
                          setEditingText(todo.description);
                        }}
                      >
                        <Text style={[styles.todoText, todo.completed && styles.todoTextCompleted]}>
                          {todo.description}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Priority Selector */}
                    <View style={styles.priorityRow}>
                      {['low', 'medium', 'high'].map((priority) => (
                        <TouchableOpacity
                          key={priority}
                          style={[
                            styles.priorityButton,
                            todo.priority === priority && styles.priorityButtonActive,
                            priority === 'low' && todo.priority === priority && styles.priorityLow,
                            priority === 'medium' && todo.priority === priority && styles.priorityMedium,
                            priority === 'high' && todo.priority === priority && styles.priorityHigh,
                          ]}
                          onPress={() => handleUpdatePriority(todo._id!, priority as 'low' | 'medium' | 'high')}
                        >
                          <Text style={[
                            styles.priorityButtonText,
                            todo.priority === priority && styles.priorityButtonTextActive
                          ]}>
                            {priority.charAt(0).toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteTodo(todo._id!)}
                  >
                    <FontAwesome5 name="trash" size={14} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </ScrollView>

          {/* Footer with Done Button */}
          <View style={styles.footer}>
            {hasUnsavedChanges && (
              <View style={styles.unsavedIndicator}>
                <FontAwesome5 name="exclamation-circle" size={12} color="#f59e0b" />
                <Text style={styles.unsavedText}>You have unsaved changes</Text>
              </View>
            )}
            <View style={styles.footerButtons}>
              <TouchableOpacity
                style={[styles.footerButton, styles.cancelButton]}
                onPress={handleCancel}
                disabled={isSaving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.footerButton,
                  styles.doneButton,
                  (!hasUnsavedChanges || isSaving) && styles.doneButtonDisabled
                ]}
                onPress={handleSaveChanges}
                disabled={!hasUnsavedChanges || isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.doneButtonText}>Done</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#18181b',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    padding: 4,
  },
  addTodoSection: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  addTodoInput: {
    flex: 1,
    backgroundColor: '#27272a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#ffffff',
    fontSize: 16,
  },
  addTodoButton: {
    backgroundColor: '#22c55e',
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todoList: {
    padding: 16,
  },
  emptyText: {
    color: '#71717a',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 40,
  },
  todoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  checkmark: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '900',
  },
  todoContent: {
    flex: 1,
    gap: 8,
  },
  todoText: {
    color: '#ffffff',
    fontSize: 16,
  },
  todoTextCompleted: {
    textDecorationLine: 'line-through',
    color: '#71717a',
  },
  editInput: {
    color: '#ffffff',
    fontSize: 16,
    backgroundColor: '#18181b',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#22c55e',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  priorityButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#18181b',
    borderWidth: 1,
    borderColor: '#3f3f46',
    minWidth: 32,
    alignItems: 'center',
  },
  priorityButtonActive: {
    borderWidth: 1.5,
  },
  priorityLow: {
    backgroundColor: '#14532d',
    borderColor: '#22c55e',
  },
  priorityMedium: {
    backgroundColor: '#713f12',
    borderColor: '#f59e0b',
  },
  priorityHigh: {
    backgroundColor: '#7f1d1d',
    borderColor: '#ef4444',
  },
  priorityButtonText: {
    color: '#71717a',
    fontSize: 11,
    fontWeight: '600',
  },
  priorityButtonTextActive: {
    color: '#ffffff',
  },
  deleteButton: {
    padding: 8,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#27272a',
    padding: 16,
    gap: 12,
  },
  unsavedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
  },
  unsavedText: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: '500',
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  footerButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#27272a',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  doneButton: {
    backgroundColor: '#22c55e',
  },
  doneButtonDisabled: {
    backgroundColor: '#3f3f46',
    opacity: 0.5,
  },
  doneButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
