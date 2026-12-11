
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import * as SecureStore from 'expo-secure-store';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

type AskQuestionScreenProps = {
  onBack: () => void;
};

type InputMode = 'Text' | 'Voice';

type ApiResponse = {
  success?: boolean;
  message?: string;
};

const TEXT_LIMIT = 500;
const VOICE_LIMIT = 60;
const TOKEN_KEY = 'omdg_token';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export default function AskQuestionScreen({
  onBack,
}: AskQuestionScreenProps) {
  const [inputMode, setInputMode] = useState<InputMode>('Text');
  const [question, setQuestion] = useState('');
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordedDurationSeconds, setRecordedDurationSeconds] = useState(0);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);

  const player = useAudioPlayer(recordingUri);
  const playerStatus = useAudioPlayerStatus(player);

  const wasRecording = useRef(false);

  const recordingSeconds = Math.min(
    VOICE_LIMIT,
    Math.floor(recorderState.durationMillis / 1000),
  );

  const formattedTime = `00:${String(recordingSeconds).padStart(2, '0')}`;

  useEffect(() => {
    if (wasRecording.current && !recorderState.isRecording) {
      const uri = recorder.uri;
      setRecordingUri(uri || null);

      setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
      }).catch(() => {});
    }

    wasRecording.current = recorderState.isRecording;
  }, [recorderState.isRecording, recorder, recorderState.durationMillis]);

  async function startRecording() {
    try {
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Microphone permission required',
          'Please allow microphone access to record your question.',
        );
        return;
      }

      setRecordingUri(null);
      setRecordedDurationSeconds(0);

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record({ forDuration: VOICE_LIMIT });
    } catch {
      Alert.alert(
        'Recording error',
        'Unable to start recording. Please try again.',
      );
    }
  }

  async function stopRecording() {
    try {
      const duration = Math.ceil(
        recorderState.durationMillis / 1000,
      );

      setRecordedDurationSeconds(
        Math.min(VOICE_LIMIT, duration),
      );

      await recorder.stop();
    } catch {
      Alert.alert(
        'Recording error',
        'Unable to stop recording. Please try again.',
      );
    }
  }

  async function togglePlayback() {
    if (!recordingUri) {
      return;
    }

    try {
      if (playerStatus.playing) {
        player.pause();
      } else {
        if (playerStatus.currentTime >= playerStatus.duration) {
          player.seekTo(0);
        }

        player.play();
      }
    } catch {
      Alert.alert('Playback error', 'Unable to play this recording.');
    }
  }

  async function reRecord() {
    player.pause();
    player.seekTo(0);
    setRecordingUri(null);
    setRecordedDurationSeconds(0);
  }

  async function getAuthToken(): Promise<string | null> {
    return SecureStore.getItemAsync(TOKEN_KEY);
  }

  async function submitTextQuestion(token: string) {
    const trimmedQuestion = question.trim();

    const response = await fetch(`${API_URL}/questions/text`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: trimmedQuestion,
      }),
    });

    const result = await response.json().catch(() => null) as ApiResponse | null;

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message || 'Unable to submit your question.',
      );
    }

    return result;
  }

  async function submitVoiceQuestion(token: string) {
    if (!recordingUri) {
      throw new Error('Please record your question first.');
    }

    const durationSeconds = recordedDurationSeconds;

    if (durationSeconds < 1 || durationSeconds > VOICE_LIMIT) {
      throw new Error(
        'Recording duration must be between 1 and 60 seconds.',
      );
    }

    const formData = new FormData();

    formData.append('durationSeconds', String(durationSeconds));

    const audioFile = new File(recordingUri);

    formData.append('audio', audioFile, 'question.m4a');

    const response = await expoFetch(`${API_URL}/questions/voice`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const result = await response.json().catch(() => null) as ApiResponse | null;

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message || 'Unable to submit your voice question.',
      );
    }

    return result;
  }

  async function handleSendQuestion() {
    if (isSubmitting) {
      return;
    }

    if (inputMode === 'Text') {
      if (!question.trim()) {
        Alert.alert(
          'Question required',
          'Please enter your question before continuing.',
        );
        return;
      }

      if (question.trim().length > TEXT_LIMIT) {
        Alert.alert(
          'Question too long',
          `Your question cannot exceed ${TEXT_LIMIT} characters.`,
        );
        return;
      }
    } else {
      if (recorderState.isRecording) {
        Alert.alert(
          'Recording in progress',
          'Please stop and review your recording before sending.',
        );
        return;
      }

      if (!recordingUri) {
        Alert.alert(
          'Voice recording required',
          'Please record and review your question before continuing.',
        );
        return;
      }
    }

    if (!API_URL) {
      Alert.alert(
        'Configuration error',
        'The backend API URL is not configured.',
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getAuthToken();

      if (!token) {
        throw new Error(
          'Your login session was not found. Please log in again.',
        );
      }

      if (inputMode === 'Text') {
        await submitTextQuestion(token);
      } else {
        await submitVoiceQuestion(token);
      }

      Alert.alert(
        'Question submitted',
        'Your question has been received successfully.',
        [
          {
            text: 'OK',
            onPress: onBack,
          },
        ],
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.';

      Alert.alert('Submission failed', message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.7}
          disabled={isSubmitting}
        >
          <Text style={styles.backArrow}>‹</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Ask a Question</Text>

        <Text style={styles.subtitle}>
          Share what's on your mind. Your moment matters.
        </Text>
      </View>

      {/* Input Mode */}
      <View style={styles.modeContainer}>
        <TouchableOpacity
          style={[
            styles.modeButton,
            inputMode === 'Text' && styles.activeModeButton,
          ]}
          onPress={() => setInputMode('Text')}
          activeOpacity={0.8}
          disabled={isSubmitting || recorderState.isRecording}
        >
          <Text
            style={[
              styles.modeText,
              inputMode === 'Text' && styles.activeModeText,
            ]}
          >
            Write a Question
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeButton,
            inputMode === 'Voice' && styles.activeModeButton,
          ]}
          onPress={() => setInputMode('Voice')}
          activeOpacity={0.8}
          disabled={isSubmitting || recorderState.isRecording}
        >
          <Text
            style={[
              styles.modeText,
              inputMode === 'Voice' && styles.activeModeText,
            ]}
          >
            Voice Question
          </Text>
        </TouchableOpacity>
      </View>

      {/* Text Mode */}
      {inputMode === 'Text' && (
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>Your Question</Text>

          <TextInput
            style={styles.textInput}
            placeholder="Type what's on your mind..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            maxLength={TEXT_LIMIT}
            value={question}
            onChangeText={setQuestion}
            editable={!isSubmitting}
          />

          <View style={styles.counterRow}>
            <Text style={styles.inputHint}>
              Keep your question clear and simple.
            </Text>

            <Text style={styles.counter}>
              {question.length}/{TEXT_LIMIT}
            </Text>
          </View>
        </View>
      )}

      {/* Voice Mode */}
      {inputMode === 'Voice' && (
        <View style={styles.voiceCard}>
          <View style={styles.microphoneCircle}>
            <Text style={styles.microphoneIcon}>♫</Text>
          </View>

          <Text style={styles.voiceTitle}>
            {recorderState.isRecording
              ? 'Recording your question'
              : recordingUri
                ? 'Recording complete'
                : 'Record your question'}
          </Text>

          <Text style={styles.voiceDescription}>
            You can record a voice question for up to 60 seconds.
          </Text>

          <Text style={styles.timer}>{formattedTime}</Text>

          <Text style={styles.timeLimit}>
            Maximum duration: 01:00
          </Text>

          {recorderState.isRecording ? (
            <TouchableOpacity
              style={styles.stopButton}
              onPress={stopRecording}
              activeOpacity={0.8}
            >
              <Text style={styles.stopButtonText}>STOP RECORDING</Text>
            </TouchableOpacity>
          ) : recordingUri ? (
            <View style={styles.recordingActions}>
              <TouchableOpacity
                style={styles.playButton}
                onPress={togglePlayback}
                activeOpacity={0.8}
                disabled={isSubmitting}
              >
                <Text style={styles.playButtonText}>
                  {playerStatus.playing ? 'PAUSE' : 'PLAY RECORDING'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.rerecordButton}
                onPress={reRecord}
                activeOpacity={0.8}
                disabled={isSubmitting}
              >
                <Text style={styles.rerecordText}>RE-RECORD</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.recordButton}
              onPress={startRecording}
              activeOpacity={0.8}
              disabled={isSubmitting}
            >
              <Text style={styles.recordButtonText}>
                START RECORDING
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Send */}
      <TouchableOpacity
        style={[
          styles.sendButton,
          isSubmitting && styles.disabledButton,
        ]}
        onPress={handleSendQuestion}
        activeOpacity={0.85}
        disabled={isSubmitting}
      >
        <Text style={styles.sendButtonText}>
          {isSubmitting ? 'SUBMITTING...' : 'SEND QUESTION'}
        </Text>

        {!isSubmitting && (
          <Text style={styles.sendArrow}>›</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.footerNote}>
        You can review your question before proceeding.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  header: {
    marginBottom: spacing.xl,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },

  backArrow: {
    fontSize: 30,
    color: colors.primary,
    marginRight: spacing.xs,
  },

  backText: {
    fontSize: typography.fontSize.body,
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },

  heading: {
    fontSize: typography.fontSize.heading,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  subtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    lineHeight: typography.lineHeight.body,
  },

  modeContainer: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: spacing.radius.medium,
    padding: spacing.xs,
    marginBottom: spacing.xl,
  },

  modeButton: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: spacing.radius.small,
  },

  activeModeButton: {
    backgroundColor: colors.primary,
  },

  modeText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },

  activeModeText: {
    color: colors.surface,
  },

  inputCard: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    minHeight: 245,
  },

  inputLabel: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.md,
  },

  textInput: {
    minHeight: 155,
    fontSize: typography.fontSize.body,
    color: colors.textPrimary,
    lineHeight: typography.lineHeight.body,
  },

  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },

  inputHint: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    flex: 1,
  },

  counter: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
  },

  voiceCard: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    minHeight: 320,
  },

  microphoneCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },

  microphoneIcon: {
    fontSize: 32,
    color: colors.primary,
  },

  voiceTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  voiceDescription: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 19,
  },

  timer: {
    fontSize: 38,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginTop: spacing.xl,
    fontVariant: ['tabular-nums'],
  },

  timeLimit: {
    fontSize: typography.fontSize.xs,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },

  recordButton: {
    backgroundColor: colors.primary,
    minHeight: 50,
    borderRadius: spacing.radius.medium,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recordButtonText: {
    color: colors.surface,
    fontWeight: typography.fontWeight.bold,
    fontSize: typography.fontSize.sm,
    letterSpacing: 0.7,
  },

  stopButton: {
    backgroundColor: colors.error,
    minHeight: 50,
    borderRadius: spacing.radius.medium,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stopButtonText: {
    color: colors.surface,
    fontWeight: typography.fontWeight.bold,
    fontSize: typography.fontSize.sm,
    letterSpacing: 0.7,
  },

  recordingActions: {
    width: '100%',
    gap: spacing.md,
  },

  playButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: spacing.radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },

  playButtonText: {
    color: colors.surface,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },

  rerecordButton: {
    minHeight: 46,
    borderRadius: spacing.radius.medium,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rerecordText: {
    color: colors.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },

  sendButton: {
    backgroundColor: colors.primary,
    borderRadius: spacing.radius.medium,
    minHeight: 54,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  disabledButton: {
    opacity: 0.6,
  },

  sendButtonText: {
    color: colors.surface,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 1,
  },

  sendArrow: {
    color: colors.surface,
    fontSize: 28,
  },

  footerNote: {
    fontSize: typography.fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
