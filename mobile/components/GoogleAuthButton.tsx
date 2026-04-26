import { useState } from 'react';
import { Pressable, Text, StyleSheet, Alert, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as QueryParams from 'expo-auth-session/build/QueryParams';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '../lib/supabase';
import { router } from 'expo-router';

WebBrowser.maybeCompleteAuthSession();

export function GoogleAuthButton({ isRegister = false }: { isRegister?: boolean }) {
  const [loading, setLoading] = useState(false);

  const performOAuth = async () => {
    setLoading(true);
    try {
      const redirectUri = makeRedirectUri();
      console.log("🚨 EXPO REDIRECT URI IS:", redirectUri);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUri,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;
      if (!data?.url) throw new Error('No OAuth URL returned');

      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);

      if (res.type === 'success') {
        const { url } = res;
        const { params, errorCode } = QueryParams.getQueryParams(url);
        if (errorCode) throw new Error(errorCode);
        
        const { access_token, refresh_token } = params;
        if (!access_token) throw new Error('No access token in redirect URL');

        const { error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token: refresh_token || '',
        });

        if (sessionError) throw sessionError;
        
        // Let the root layout handle the actual redirect to dashboard upon session change,
        // but we can enforce navigation here as a fallback
        if (isRegister) {
          router.replace('/(onboarding)/choose-level');
        } else {
          router.replace('/');
        }
      }
    } catch (err: any) {
      Alert.alert('Google Sign-In Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.or}>OR</Text>
        <View style={styles.line} />
      </View>
      <Pressable style={styles.btn} onPress={performOAuth} disabled={loading}>
        <Text style={styles.btnText}>{loading ? '...' : 'Continue with Google'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  or: {
    marginHorizontal: 10,
    color: '#888',
    fontWeight: '600',
    fontSize: 12,
  },
  btn: {
    backgroundColor: '#4285F4',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
