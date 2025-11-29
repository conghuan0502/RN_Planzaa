import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, Pressable } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

interface Participant {
  user: {
    _id?: string;
    id?: string;
    name: string;
    email?: string;
    user?: {
      _id: string;
      name: string;
      email?: string;
    };
  };
  status: 'yes' | 'no' | 'maybe';
  joinedAt: string;
}

interface ParticipantsModalProps {
  visible: boolean;
  onClose: () => void;
  participants: Participant[];
  creator?: {
    _id: string;
    name: string;
    email?: string;
  };
}

export default function ParticipantsModal({ visible, onClose, participants, creator }: ParticipantsModalProps) {
  // Filter out the creator from participants list (they're shown separately as host)
  const filteredParticipants = React.useMemo(() => {
    if (!creator) return participants;

    return participants.filter((p) => {
      const participantUserId = p.user?.user?._id || p.user?._id || p.user?.id;
      const creatorId = creator._id;
      return participantUserId !== creatorId;
    });
  }, [participants, creator]);

  // Debug log when participants change
  React.useEffect(() => {
    if (visible) {
      console.log('🔍 ParticipantsModal: Opened with', participants.length, 'participants');
      console.log('🔍 Filtered to:', filteredParticipants.length, 'participants (excluding host)');
      console.log('📊 Participants status:', filteredParticipants.map(p => ({
        name: p.user?.user?.name || p.user?.name,
        status: p.status
      })));
    }
  }, [visible, participants, filteredParticipants]);

  const getRsvpColor = (status: 'yes' | 'no' | 'maybe') => {
    switch (status) {
      case 'yes': return '#10b981';
      case 'no': return '#ef4444';
      case 'maybe': return '#f59e0b';
      default: return '#71717a';
    }
  };

  const getRsvpIcon = (status: 'yes' | 'no' | 'maybe') => {
    switch (status) {
      case 'yes': return 'check';
      case 'no': return 'times';
      case 'maybe': return 'question';
      default: return 'circle';
    }
  };

  const getRsvpLabel = (status: 'yes' | 'no' | 'maybe') => {
    switch (status) {
      case 'yes': return 'Going';
      case 'no': return 'Not Going';
      case 'maybe': return 'Maybe';
      default: return 'Unknown';
    }
  };

  // Count participants by status (using filtered list)
  const goingCount = filteredParticipants.filter(p => p.status === 'yes').length;
  const maybeCount = filteredParticipants.filter(p => p.status === 'maybe').length;
  const notGoingCount = filteredParticipants.filter(p => p.status === 'no').length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <FontAwesome5 name="users" size={20} color="#3b82f6" />
              <Text style={styles.headerTitle}>Participants</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{filteredParticipants.length + 1}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <FontAwesome5 name="times" size={20} color="#71717a" />
            </TouchableOpacity>
          </View>

          {/* Stats Summary */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <FontAwesome5 name="check-circle" size={14} color="#10b981" />
              <Text style={styles.statLabel}>Going</Text>
              <Text style={styles.statValue}>{goingCount}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <FontAwesome5 name="question-circle" size={14} color="#f59e0b" />
              <Text style={styles.statLabel}>Maybe</Text>
              <Text style={styles.statValue}>{maybeCount}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <FontAwesome5 name="times-circle" size={14} color="#ef4444" />
              <Text style={styles.statLabel}>Not Going</Text>
              <Text style={styles.statValue}>{notGoingCount}</Text>
            </View>
          </View>

          {/* Participants List */}
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Creator */}
            {creator && (
              <View style={styles.participantItem}>
                <View style={styles.participantLeft}>
                  <View style={styles.avatarContainer}>
                    <FontAwesome5 name="crown" size={16} color="#f59e0b" />
                  </View>
                  <View style={styles.participantInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.participantName}>{creator.name}</Text>
                      <View style={styles.hostBadge}>
                        <Text style={styles.hostBadgeText}>Host</Text>
                      </View>
                    </View>
                    {creator.email && (
                      <Text style={styles.participantEmail}>{creator.email}</Text>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* Participants */}
            {filteredParticipants.map((participant, index) => {
              const userData = participant.user?.user || participant.user;
              const userName = userData?.name || 'Unknown User';
              const userEmail = userData?.email;
              const userId = userData?._id || userData?.id || index;

              return (
                <View key={userId} style={styles.participantItem}>
                  <View style={styles.participantLeft}>
                    <View style={styles.avatarContainer}>
                      <FontAwesome5 name="user" size={16} color="#71717a" />
                    </View>
                    <View style={styles.participantInfo}>
                      <Text style={styles.participantName}>{userName}</Text>
                      {userEmail && (
                        <Text style={styles.participantEmail}>{userEmail}</Text>
                      )}
                    </View>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: getRsvpColor(participant.status) + '20' }
                  ]}>
                    <FontAwesome5
                      name={getRsvpIcon(participant.status)}
                      size={10}
                      color={getRsvpColor(participant.status)}
                    />
                    <Text style={[
                      styles.statusText,
                      { color: getRsvpColor(participant.status) }
                    ]}>
                      {getRsvpLabel(participant.status)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {filteredParticipants.length === 0 && (
              <View style={styles.emptyState}>
                <FontAwesome5 name="user-slash" size={48} color="#3f3f46" />
                <Text style={styles.emptyStateText}>No participants yet</Text>
                <Text style={styles.emptyStateSubtext}>
                  Be the first to join this event!
                </Text>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#18181b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  countBadge: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: 'center',
  },
  countBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#27272a',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#3f3f46',
  },
  statLabel: {
    color: '#a1a1aa',
    fontSize: 13,
    fontWeight: '500',
  },
  statValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  scrollView: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#27272a',
    borderRadius: 12,
    marginBottom: 8,
  },
  participantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  participantInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  participantName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  participantEmail: {
    fontSize: 13,
    color: '#71717a',
    marginTop: 2,
  },
  hostBadge: {
    backgroundColor: '#f59e0b20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  hostBadgeText: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyStateSubtext: {
    color: '#71717a',
    fontSize: 14,
    marginTop: 8,
  },
});
