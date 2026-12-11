
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

const TOKEN_KEY = 'omdg_token';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

type Question = {
  id: string;
  type: 'TEXT' | 'VOICE';
  text: string | null;
  durationSeconds: number | null;
  audioAvailable: boolean;
  status: string;
  createdAt: string;
};

type HistoryResponse = {
  success: boolean;
  count: number;
  questions: Question[];
  message?: string;
};

export default function ActivityScreen() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioErrorId, setAudioErrorId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState('');

  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const loadQuestions = useCallback(async () => {
    try {
      setError('');

      if (!API_URL) {
        throw new Error('API URL is not configured');
      }

      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Please log in again');
      }

      const response = await fetch(`${API_URL}/questions?limit=50`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      const result = await response.json() as HistoryResponse;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to load question history'
        );
      }

      setQuestions(result.questions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    return () => {
      player.pause();
    };
  }, [player]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadQuestions();
  };

  const handleAudioPlayback = useCallback(async (question: Question) => {
    try {
      setAudioError('');
      setAudioErrorId(null);

      // Same recording: pause, resume, or replay.
      if (activeAudioId === question.id) {
        if (playerStatus.playing) {
          player.pause();
          return;
        }

        // If playback has reached the end, start again from zero.
        const playbackFinished =
          playerStatus.duration > 0 &&
          playerStatus.currentTime >= playerStatus.duration - 0.25;

        if (playbackFinished) {
          await player.seekTo(0);
        }

        player.play();
        return;
      }

      if (!API_URL) {
        throw new Error('API URL is not configured');
      }

      setLoadingAudioId(question.id);

      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Please log in again');
      }

      player.pause();

      player.replace({
        uri: `${API_URL}/questions/${question.id}/audio`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setActiveAudioId(question.id);
      player.play();
    } catch (err) {
      setAudioErrorId(question.id);
      setAudioError(
        err instanceof Error
          ? err.message
          : 'Unable to play this recording'
      );
    } finally {
      setLoadingAudioId(null);
    }
  }, [activeAudioId, player, playerStatus.playing, playerStatus.currentTime, playerStatus.duration]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'SUBMITTED':
        return 'Submitted';
      case 'PROCESSING':
        return 'Processing';
      case 'ANSWERED':
        return 'Answered';
      default:
        return status;
    }
  };

  const renderQuestion = ({ item }: { item: Question }) => {
    const isActive = activeAudioId === item.id;
    const isPlaying = isActive && playerStatus.playing;
    const isLoadingAudio = loadingAudioId === item.id;

    return (
      <View style={styles.questionCard}>
        <View style={styles.cardHeader}>
          <View style={styles.typeContainer}>
            <Text style={styles.typeIcon}>
              {item.type === 'VOICE' ? '🎙' : '✎'}
            </Text>

            <Text style={styles.typeText}>
              {item.type === 'VOICE' ? 'Voice question' : 'Text question'}
            </Text>
          </View>

          <Text style={styles.status}>
            {getStatusLabel(item.status)}
          </Text>
        </View>

        {item.type === 'TEXT' ? (
          <Text style={styles.questionText}>
            {item.text}
          </Text>
        ) : (
          <View style={styles.voiceContainer}>
            <Text style={styles.voiceText}>
              Voice recording
            </Text>

            <Text style={styles.duration}>
              {item.durationSeconds ?? 0} seconds
            </Text>

            {item.audioAvailable && (
              <TouchableOpacity
                style={styles.playButton}
                onPress={() => handleAudioPlayback(item)}
                activeOpacity={0.8}
                disabled={isLoadingAudio}
              >
                {isLoadingAudio ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.playButtonText}>
                    {isPlaying ? 'Ⅱ  Pause' : '▶  Play'}
                  </Text>
                )}
              </TouchableOpacity>
            )}

            {audioErrorId === item.id && (
              <Text style={styles.audioError}>
                {audioError}
              </Text>
            )}
          </View>
        )}

        <View style={styles.divider} />

        <Text style={styles.date}>
          {formatDate(item.createdAt)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          Loading your activity...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          Your Activity
        </Text>

        <Text style={styles.description}>
          Your questions and responses will appear here.
        </Text>
      </View>

      {error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>
            {error}
          </Text>

          <Text
            style={styles.retryText}
            onPress={() => {
              setLoading(true);
              loadQuestions();
            }}
          >
            Try again
          </Text>
        </View>
      ) : (
        <FlatList
          data={questions}
          keyExtractor={(item) => item.id}
          renderItem={renderQuestion}
          contentContainerStyle={
            questions.length === 0
              ? styles.emptyList
              : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.iconCircle}>
                <Text style={styles.icon}>↗</Text>
              </View>

              <Text style={styles.emptyTitle}>
                No questions yet
              </Text>

              <Text style={styles.emptyDescription}>
                Your journey with OMDG starts with a question.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },

  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  description: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },

  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EAF0',
    padding: spacing.lg,
    marginBottom: spacing.md,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },

  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  typeIcon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },

  typeText: {
    fontSize: typography.fontSize.body,
    fontWeight: '600',
    color: colors.primary,
  },

  status: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.textSecondary,
  },

  questionText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    lineHeight: typography.lineHeight.body,
  },

  voiceContainer: {
    paddingVertical: spacing.sm,
  },

  voiceText: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },

  duration: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },

  playButton: {
    backgroundColor: colors.primary,
    borderRadius: spacing.radius.medium,
    paddingHorizontal: spacing.lg,
    minHeight: 40,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
    minWidth: 105,
  },

  playButtonText: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.sm,
    fontWeight: '600',
  },

  audioError: {
    color: '#C0392B',
    fontSize: typography.fontSize.xs + 1,
    marginTop: spacing.sm,
  },

  divider: {
    height: 1,
    backgroundColor: '#E8EAF0',
    marginVertical: spacing.md,
  },

  date: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.textMuted,
  },

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },

  loadingText: {
    color: colors.textSecondary,
    marginTop: spacing.md,
  },

  errorText: {
    color: colors.textSecondary,
    textAlign: 'center',
  },

  retryText: {
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.lg,
  },

  emptyList: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
  },

  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },

  icon: {
    fontSize: 34,
    color: colors.primary,
  },

  emptyTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  emptyDescription: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
