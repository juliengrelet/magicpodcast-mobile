import { ScheduleData, scheduleService } from '@/API/scheduleService';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const DAYS_OF_WEEK = [
  { label: 'Dimanche', value: 0, short: 'Dim' },
  { label: 'Lundi', value: 1, short: 'Lun' },
  { label: 'Mardi', value: 2, short: 'Mar' },
  { label: 'Mercredi', value: 3, short: 'Mer' },
  { label: 'Jeudi', value: 4, short: 'Jeu' },
  { label: 'Vendredi', value: 5, short: 'Ven' },
  { label: 'Samedi', value: 6, short: 'Sam' },
];

interface ScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  themeId: number;
  themeName: string;
}

export default function ScheduleModal({ visible, onClose, themeId, themeName }: ScheduleModalProps) {
  const queryClient = useQueryClient();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);

  const { data: schedule, isLoading: isLoadingSchedule } = useQuery({
    queryKey: ['schedules', themeId],
    queryFn: () => scheduleService.findByTheme(themeId),
    enabled: visible,
  });

  console.log("schedule : ", schedule);

  // Load existing schedule data when available
  useEffect(() => {
    if (schedule && schedule.cron) {
      const parsed = scheduleService.parseCron(schedule.cron);
      if (parsed) {
        setSelectedDay(parsed.day_of_week);
        const newTime = new Date();
        newTime.setHours(parsed.hour);
        newTime.setMinutes(parsed.minute);
        setSelectedTime(newTime);
      }
    }
  }, [schedule]);

  const createScheduleMutation = useMutation({
    mutationFn: (data: ScheduleData) => {
      return schedule ? 
        scheduleService.update(schedule.id, data) : 
        scheduleService.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules', themeId] });
      Alert.alert('Succès', 'Planning créé avec succès');
      onClose();
    },
    onError: (error) => {
      Alert.alert('Erreur', 'Impossible de créer le planning');
      console.error('Error creating schedule:', error);
    },
  });

  const handleCreateSchedule = () => {
    const scheduleData: ScheduleData = {
      theme_id: themeId,
      day_of_week: selectedDay,
      hour: selectedTime.getHours(),
      minute: selectedTime.getMinutes(),
    };

    createScheduleMutation.mutate(scheduleData);
  };

  const onTimeChange = (event: any, selectedDate?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setSelectedTime(selectedDate);
    }
  };

  const hasSchedule = schedule !== null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Planifier {themeName}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {isLoadingSchedule ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#667eea" />
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Existing Schedule Info */}
              {hasSchedule && schedule && (
                <View style={styles.existingScheduleCard}>
                  <View style={styles.scheduleIcon}>
                    <Text style={styles.scheduleIconText}>📅</Text>
                  </View>
                  <View style={styles.scheduleInfo}>
                    <Text style={styles.scheduleDay}>
                      {DAYS_OF_WEEK.find(d => d.value === scheduleService.parseCron(schedule.cron)?.day_of_week)?.label}
                    </Text>
                    <Text style={styles.scheduleTime}>
                      {String(scheduleService.parseCron(schedule.cron)?.hour || 0).padStart(2, '0')}:
                      {String(scheduleService.parseCron(schedule.cron)?.minute || 0).padStart(2, '0')}
                    </Text>
                  </View>
                  <View style={styles.scheduleStatus}>
                    <View style={styles.activeIndicator} />
                    <Text style={styles.activeText}>Actif</Text>
                  </View>
                </View>
              )}

              <Text style={styles.sectionSubtitle}>
                {hasSchedule ? 'Modifier le planning' : 'Créer un planning'}
              </Text>

              {/* Day Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Jour de la semaine</Text>
                <View style={styles.daysContainer}>
                  {DAYS_OF_WEEK.map((day) => (
                    <TouchableOpacity
                      key={day.value}
                      style={[
                        styles.dayButton,
                        selectedDay === day.value && styles.dayButtonSelected,
                      ]}
                      onPress={() => setSelectedDay(day.value)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dayButtonText,
                          selectedDay === day.value && styles.dayButtonTextSelected,
                        ]}
                      >
                        {day.short}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Time Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Heure de génération</Text>
                <TouchableOpacity
                  style={styles.timePickerButton}
                  onPress={() => setShowTimePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.timeIcon}>🕐</Text>
                  <Text style={styles.timeText}>
                    {String(selectedTime.getHours()).padStart(2, '0')}:
                    {String(selectedTime.getMinutes()).padStart(2, '0')}
                  </Text>
                </TouchableOpacity>

                {showTimePicker && (
                  <DateTimePicker
                    value={selectedTime}
                    mode="time"
                    is24Hour={true}
                    display="spinner"
                    onChange={onTimeChange}
                  />
                )}
              </View>

              {/* Save Button */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onClose}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleCreateSchedule}
                  disabled={createScheduleMutation.isPending}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#667eea', '#764ba2']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.saveButtonGradient}
                  >
                    {createScheduleMutation.isPending ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.saveButtonText}>
                        {hasSchedule ? 'Mettre à jour' : 'Enregistrer'}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222b45',
    flex: 1,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#8f9bb3',
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  existingScheduleCard: {
    backgroundColor: '#f0f3ff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#667eea',
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8f9bb3',
    marginBottom: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222b45',
    marginBottom: 12,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8f9fd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonSelected: {
    backgroundColor: '#667eea',
  },
  dayButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8f9bb3',
  },
  dayButtonTextSelected: {
    color: '#fff',
  },
  timePickerButton: {
    backgroundColor: '#f8f9fd',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  timeIcon: {
    fontSize: 24,
  },
  timeText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#222b45',
  },
  scheduleIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  scheduleIconText: {
    fontSize: 24,
  },
  scheduleInfo: {
    flex: 1,
  },
  scheduleDay: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222b45',
    marginBottom: 4,
  },
  scheduleTime: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#667eea',
  },
  scheduleStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34C759',
  },
  activeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34C759',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#edf1f7',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8f9bb3',
  },
  saveButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
