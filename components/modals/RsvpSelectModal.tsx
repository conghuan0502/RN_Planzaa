import React, { useState } from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';

export interface RsvpSelectModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (status: 'yes' | 'no' | 'maybe') => void;
}

export function RsvpSelectModal({ visible, onClose, onConfirm }: RsvpSelectModalProps) {
  const [selected, setSelected] = useState<'yes' | 'no' | 'maybe'>('yes');

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Choose RSVP</Text>
            <Pressable onPress={onClose} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Close">
              <FontAwesome5 name="times" size={18} color="#ffffff" />
            </Pressable>
          </View>

          <View style={styles.optionsRow}>
            {(['yes', 'maybe', 'no'] as const).map((opt) => (
              <Pressable
                key={opt}
                onPress={() => setSelected(opt)}
                style={[styles.optionButton, selected === opt && styles.optionSelected]}
                accessibilityRole="button"
              >
                <Text style={[styles.optionText, selected === opt && styles.optionTextSelected]}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.actions}>
            <Pressable style={styles.primaryButton} onPress={() => onConfirm(selected)} accessibilityRole="button">
              <FontAwesome5 name="check" size={16} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Confirm</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#18181b',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  iconButton: {
    padding: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    marginBottom: 16,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#27272a',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  optionSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  optionText: {
    color: '#e4e4e7',
    fontSize: 16,
    fontWeight: '600',
  },
  optionTextSelected: {
    color: '#ffffff',
  },
  actions: {
    gap: 10,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default RsvpSelectModal;


