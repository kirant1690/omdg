
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as SecureStore from 'expo-secure-store';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import colors from './src/theme/colors';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import ActivityScreen from './src/screens/ActivityScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AskQuestionScreen from './src/screens/AskQuestionScreen';

import AppHeader from './src/components/AppHeader';
import BottomNavigation, {
  Tab,
} from './src/components/BottomNavigation';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>('Home');
  const [showAskQuestion, setShowAskQuestion] = useState(false);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      iosClientId: IOS_CLIENT_ID,
      offlineAccess: false,
    });

    checkExistingSession();
  }, []);

  async function checkExistingSession() {
    try {
      const token = await SecureStore.getItemAsync('omdg_token');

      if (!token || !API_URL) {
        return;
      }

      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        await SecureStore.deleteItemAsync('omdg_token');
      }
    } catch {
      // Keep the app usable if the backend is temporarily unavailable.
    } finally {
      setCheckingSession(false);
    }
  }

  async function handleGoogleLogin() {
    if (!API_URL || !WEB_CLIENT_ID) {
      Alert.alert(
        'Configuration error',
        'Google or API configuration is missing.',
      );
      return;
    }

    try {
      setLoading(true);

      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const result = await GoogleSignin.signIn();

      if (result.type !== 'success') {
        return;
      }

      const idToken = result.data.idToken;

      if (!idToken) {
        throw new Error('Google did not return an ID token.');
      }

      const response = await fetch(`${API_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Login failed.');
      }

      await SecureStore.setItemAsync('omdg_token', data.token);

      setUser(data.user);
      setActiveTab('Home');
      setShowAskQuestion(false);
    } catch (error: any) {
      if (error?.code !== 'SIGN_IN_CANCELLED') {
        Alert.alert(
          'Login failed',
          error?.message || 'Unable to sign in. Please try again.',
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await SecureStore.deleteItemAsync('omdg_token');
      await GoogleSignin.signOut();

      setUser(null);
      setActiveTab('Home');
      setShowAskQuestion(false);
    } catch {
      Alert.alert('Error', 'Unable to sign out. Please try again.');
    }
  }

  function handleAskQuestion() {
    setShowAskQuestion(true);
  }

  function handleBackFromQuestion() {
    setShowAskQuestion(false);
  }

  function renderActiveScreen() {
    if (!user) {
      return null;
    }

    if (showAskQuestion) {
      return (
        <AskQuestionScreen
          onBack={handleBackFromQuestion}
        />
      );
    }

    switch (activeTab) {
      case 'Home':
        return (
          <HomeScreen
            userName={user.name || 'User'}
            onAskQuestion={handleAskQuestion}
          />
        );

      case 'Activity':
        return <ActivityScreen />;

      case 'Profile':
        return (
          <ProfileScreen
            userName={user.name || 'User'}
            userEmail={user.email || ''}
            onLogout={handleLogout}
          />
        );

      default:
        return null;
    }
  }

  if (checkingSession) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={['top', 'right', 'bottom', 'left']}
      >
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView
        style={styles.container}
        edges={['top', 'right', 'bottom', 'left']}
      >
        <StatusBar style="dark" />
        <LoginScreen
          loading={loading}
          onGoogleLogin={handleGoogleLogin}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'right', 'bottom', 'left']}
    >
      <StatusBar style="dark" />

      <View style={styles.appContent}>
        {!showAskQuestion && (
          <AppHeader userName={user.name || 'User'} />
        )}

        <View style={styles.screenContent}>
          {renderActiveScreen()}
        </View>

        {!showAskQuestion && (
          <BottomNavigation
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  appContent: {
    flex: 1,
  },

  screenContent: {
    flex: 1,
  },
});
