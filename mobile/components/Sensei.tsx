import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, Path, G, Rect, Defs, RadialGradient, LinearGradient, Stop } from 'react-native-svg';
import type { SenseiState } from '../lib/senseiState';
import type { PhonemeFrame } from '../lib/phonemeMap';
import { mouthAt } from '../lib/phonemeMap';
import { useSettings } from '../hooks/useSettings';

const BG: Record<SenseiState, string> = {
  idle: '#1a1a2e', listening: '#0f2a4a', thinking: '#2a1a4a',
  speaking: '#0a2a1a', happy: '#2a1a2a', sad: '#1a2233', celebrating: '#2a1a00',
};

const LABEL: Record<SenseiState, string> = {
  idle: '先生', listening: '聴いています…', thinking: '考えています…',
  speaking: '話しています', happy: '正解！🌸', sad: '惜しい！', celebrating: '素晴らしい！✨',
};

interface Props {
  state: SenseiState;
  phonemes?: PhonemeFrame[];
  speakingStartedAt?: number | null;
}

// ── KAWAII character (cute pink girl) ──
function KawaiiAvatar({ state, mouth }: { state: SenseiState; mouth: string }) {
  const isOpen = state === 'speaking' && mouth !== 'closed';
  const happy = state === 'happy' || state === 'celebrating';
  const sad = state === 'sad';
  const hairColor = state === 'celebrating' ? '#ff6eb4' : '#ff4da6';

  return (
    <Svg width={200} height={240} viewBox="0 0 100 120">
      <Defs>
        <RadialGradient id="kSkin" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#ffe8d6" /><Stop offset="100%" stopColor="#ffcba4" />
        </RadialGradient>
        <LinearGradient id="kHair" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#ff80c0" /><Stop offset="100%" stopColor={hairColor} />
        </LinearGradient>
        <LinearGradient id="kBody" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#ff80c0" /><Stop offset="100%" stopColor="#e91e8c" />
        </LinearGradient>
      </Defs>

      {/* Body */}
      <Path d="M 25 90 Q 25 120 75 120 Q 75 120 75 90 Z" fill="url(#kBody)" />
      <Rect x="43" y="76" width="14" height="16" rx="4" fill="#ffe8d6" />
      {/* Bow on top */}
      <Path d="M 40 10 Q 50 5 60 10 Q 50 15 40 10 Z" fill="#ff4da6" />
      <Path d="M 60 10 Q 70 5 60 10 Q 60 15 60 10 Z" fill="#ff80c0" />
      <Path d="M 40 10 Q 30 5 40 10 Q 40 15 40 10 Z" fill="#ff80c0" />
      <Circle cx="50" cy="10" r="3.5" fill="#ffcce8" />
      {/* Hair back */}
      <Ellipse cx="50" cy="42" rx="29" ry="32" fill="url(#kHair)" />
      {/* Side twin tails */}
      <Path d="M 21 55 Q 8 70 15 85" stroke={hairColor} strokeWidth="9" fill="none" strokeLinecap="round" />
      <Path d="M 79 55 Q 92 70 85 85" stroke={hairColor} strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* Face */}
      <Ellipse cx="50" cy="48" rx="24" ry="26" fill="url(#kSkin)" />
      {/* Bangs */}
      <Path d="M 26 42 Q 30 22 50 20 Q 70 22 74 42 Q 64 30 50 32 Q 36 30 26 42 Z" fill="url(#kHair)" />
      {/* Ears */}
      <Ellipse cx="26" cy="50" rx="5" ry="6" fill="#ffcba4" />
      <Ellipse cx="74" cy="50" rx="5" ry="6" fill="#ffcba4" />
      {/* Eyes */}
      <Ellipse cx="38" cy="47" rx="7" ry={happy ? 4 : 8} fill="white" />
      <Circle cx="38" cy={happy ? 48 : 47} r={happy ? 3 : 5} fill="#2d0040" />
      <Circle cx="38" cy={happy ? 48 : 47} r={happy ? 1.5 : 2.5} fill="#9c27b0" />
      <Circle cx="39.5" cy={happy ? 46.5 : 45.5} r="1.5" fill="white" />
      <Ellipse cx="62" cy="47" rx="7" ry={happy ? 4 : 8} fill="white" />
      <Circle cx="62" cy={happy ? 48 : 47} r={happy ? 3 : 5} fill="#2d0040" />
      <Circle cx="62" cy={happy ? 48 : 47} r={happy ? 1.5 : 2.5} fill="#9c27b0" />
      <Circle cx="63.5" cy={happy ? 46.5 : 45.5} r="1.5" fill="white" />
      {/* Lashes */}
      <Path d="M 31 43 Q 38 38 45 43" stroke="#1a0030" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <Path d="M 55 43 Q 62 38 69 43" stroke="#1a0030" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Brows */}
      <Path d={sad ? 'M 32 38 Q 38 41 44 39' : 'M 32 39 Q 38 35 44 38'} stroke="#8b0057" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <Path d={sad ? 'M 56 39 Q 62 41 68 38' : 'M 56 38 Q 62 35 68 39'} stroke="#8b0057" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {/* Nose */}
      <Circle cx="50" cy="55" r="1.5" fill="#f0a080" opacity={0.6} />
      {/* Cheeks */}
      <Ellipse cx="32" cy="58" rx="7" ry="4" fill="#ff80c0" opacity={happy ? 0.6 : 0.3} />
      <Ellipse cx="68" cy="58" rx="7" ry="4" fill="#ff80c0" opacity={happy ? 0.6 : 0.3} />
      {/* Mouth */}
      {isOpen ? (
        <G>
          <Path d="M 36 62 Q 50 74 64 62" fill="#1a0010" stroke="#c2185b" strokeWidth="1.5" strokeLinecap="round" />
          <Path d="M 38 63 Q 50 68 62 63 Q 62 70 50 71 Q 38 70 38 63 Z" fill="white" opacity={0.85} />
        </G>
      ) : (
        <Path d={happy ? 'M 36 62 Q 50 72 64 62' : sad ? 'M 38 64 Q 50 60 62 64' : 'M 38 62 Q 50 68 62 62'}
          stroke="#c2185b" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      {/* Sparkles when celebrating */}
      {state === 'celebrating' && (
        <G>
          <Path d="M 12 20 L 14 15 L 16 20 L 11 17 L 17 17 Z" fill="#ffd700" />
          <Path d="M 85 15 L 87 10 L 89 15 L 84 12 L 90 12 Z" fill="#ffd700" />
          <Circle cx="90" cy="35" r="2" fill="#ff80c0" />
        </G>
      )}
    </Svg>
  );
}

// ── STRICT character (serious sensei with glasses) ──
function StrictAvatar({ state, mouth }: { state: SenseiState; mouth: string }) {
  const isOpen = state === 'speaking' && mouth !== 'closed';
  const happy = state === 'happy' || state === 'celebrating';
  const sad = state === 'sad';
  const thinking = state === 'thinking';

  return (
    <Svg width={200} height={240} viewBox="0 0 100 120">
      <Defs>
        <RadialGradient id="sSkin" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#fde8d5" /><Stop offset="100%" stopColor="#f5c9a0" />
        </RadialGradient>
        <LinearGradient id="sHair" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#5a3a8a" /><Stop offset="100%" stopColor="#3a2060" />
        </LinearGradient>
        <LinearGradient id="sBody" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#5c35a0" /><Stop offset="100%" stopColor="#3a1a70" />
        </LinearGradient>
      </Defs>
      {/* Body / robe */}
      <Path d="M 20 90 Q 20 120 80 120 Q 80 120 80 90 Z" fill="url(#sBody)" />
      <Path d="M 44 83 L 40 105 L 50 95 L 60 105 L 56 83 Z" fill="#e8e0ff" opacity={0.2} />
      <Rect x="43" y="75" width="14" height="16" rx="3" fill="#fde8d5" />
      {/* Arms */}
      <Ellipse cx="22" cy="98" rx="9" ry="16" fill="#3a2060" />
      <Ellipse cx="78" cy="98" rx="9" ry="16" fill="#3a2060" />
      <Circle cx="22" cy="112" r="6" fill="#fde8d5" />
      <Circle cx="78" cy="112" r="6" fill="#fde8d5" />
      {/* Hair back */}
      <Ellipse cx="50" cy="44" rx="28" ry="30" fill="url(#sHair)" />
      {/* Side hair */}
      <Path d="M 22 52 Q 16 68 20 78" stroke="#3a2060" strokeWidth="7" fill="none" strokeLinecap="round" />
      <Path d="M 78 52 Q 84 68 80 78" stroke="#3a2060" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* Face */}
      <Ellipse cx="50" cy="49" rx="24" ry="26" fill="url(#sSkin)" />
      {/* Bun hair top */}
      <Circle cx="50" cy="22" r="11" fill="url(#sHair)" />
      <Circle cx="50" cy="22" r="7" fill="#4a2878" />
      <Path d="M 26 44 Q 30 24 50 22 Q 70 24 74 44 Q 64 34 50 36 Q 36 34 26 44 Z" fill="url(#sHair)" />
      {/* Ears */}
      <Ellipse cx="26" cy="52" rx="5" ry="6" fill="#f5c9a0" />
      <Ellipse cx="74" cy="52" rx="5" ry="6" fill="#f5c9a0" />
      {/* Eyes */}
      <Ellipse cx="38" cy="49" rx="7" ry={happy ? 4 : 8} fill="white" />
      <Circle cx="38" cy={happy ? 50 : 49} r={happy ? 3 : 5} fill="#1a0840" />
      <Circle cx="38" cy={happy ? 50 : 49} r={happy ? 1.5 : 2.5} fill="#7c3aed" />
      <Circle cx="39.5" cy={happy ? 48 : 47} r="1.5" fill="white" />
      <Ellipse cx="62" cy="49" rx="7" ry={happy ? 4 : 8} fill="white" />
      <Circle cx="62" cy={happy ? 50 : 49} r={happy ? 3 : 5} fill="#1a0840" />
      <Circle cx="62" cy={happy ? 50 : 49} r={happy ? 1.5 : 2.5} fill="#7c3aed" />
      <Circle cx="63.5" cy={happy ? 48 : 47} r="1.5" fill="white" />
      {/* Glasses */}
      <G opacity={0.9}>
        <Ellipse cx="38" cy="49" rx="10" ry="10" stroke="#c084fc" strokeWidth="1.8" fill="none" />
        <Ellipse cx="62" cy="49" rx="10" ry="10" stroke="#c084fc" strokeWidth="1.8" fill="none" />
        <Path d="M 48 49 L 52 49" stroke="#c084fc" strokeWidth="1.8" />
        <Path d="M 28 49 L 22 48" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
        <Path d="M 72 49 L 78 48" stroke="#c084fc" strokeWidth="1.8" strokeLinecap="round" />
      </G>
      {/* Strict eyebrows */}
      <Path d={thinking ? 'M 31 40 Q 38 37 45 40' : sad ? 'M 31 40 Q 38 43 45 41' : 'M 31 41 Q 38 37 45 40'}
        stroke="#2e0864" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <Path d={thinking ? 'M 55 40 Q 62 37 69 40' : sad ? 'M 55 41 Q 62 43 69 40' : 'M 55 40 Q 62 37 69 41'}
        stroke="#2e0864" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Nose */}
      <Path d="M 49 56 Q 50 60 51 56" stroke="#c4956e" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {/* Cheeks */}
      <Ellipse cx="32" cy="60" rx="7" ry="4" fill="#f9a8d4" opacity={happy ? 0.5 : 0.15} />
      <Ellipse cx="68" cy="60" rx="7" ry="4" fill="#f9a8d4" opacity={happy ? 0.5 : 0.15} />
      {/* Mouth - strict thin line */}
      {isOpen ? (
        <G>
          <Path d="M 37 65 Q 50 76 63 65" fill="#1a0010" stroke="#7c3aed" strokeWidth="1.5" strokeLinecap="round" />
          <Path d="M 39 66 Q 50 71 61 66 Q 61 73 50 74 Q 39 73 39 66 Z" fill="white" opacity={0.85} />
        </G>
      ) : (
        <Path d={happy ? 'M 38 65 Q 50 74 62 65' : sad ? 'M 38 67 Q 50 63 62 67' : 'M 38 65 Q 50 68 62 65'}
          stroke="#7c3aed" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </Svg>
  );
}

// ── SHIBA character (adorable shiba inu dog) ──
function ShibaAvatar({ state, mouth }: { state: SenseiState; mouth: string }) {
  const isOpen = state === 'speaking' && mouth !== 'closed';
  const happy = state === 'happy' || state === 'celebrating';
  const sad = state === 'sad';

  return (
    <Svg width={200} height={240} viewBox="0 0 100 120">
      <Defs>
        <RadialGradient id="dFur" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#f5c842" /><Stop offset="100%" stopColor="#e89a20" />
        </RadialGradient>
        <RadialGradient id="dCream" cx="50%" cy="60%" r="50%">
          <Stop offset="0%" stopColor="#fff8e7" /><Stop offset="100%" stopColor="#f5e4b0" />
        </RadialGradient>
        <LinearGradient id="dBody" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#f5c842" /><Stop offset="100%" stopColor="#c47d10" />
        </LinearGradient>
      </Defs>
      {/* Body */}
      <Path d="M 22 88 Q 22 120 78 120 Q 78 120 78 88 Z" fill="url(#dBody)" />
      <Ellipse cx="50" cy="88" rx="20" ry="8" fill="#fff8e7" opacity={0.7} />
      {/* Tail */}
      <Path d="M 76 85 Q 95 70 88 55 Q 82 65 76 75" fill="url(#dFur)" />
      {/* Head */}
      <Ellipse cx="50" cy="52" rx="28" ry="26" fill="url(#dFur)" />
      {/* Cream face patch */}
      <Ellipse cx="50" cy="56" rx="18" ry="16" fill="url(#dCream)" />
      {/* Ears - pointed shiba ears */}
      <Path d="M 22 38 L 18 15 L 36 32 Z" fill="#e89a20" />
      <Path d="M 24 37 L 21 18 L 34 33 Z" fill="#f5c060" opacity={0.6} />
      <Path d="M 78 38 L 82 15 L 64 32 Z" fill="#e89a20" />
      <Path d="M 76 37 L 79 18 L 66 33 Z" fill="#f5c060" opacity={0.6} />
      {/* Eyes */}
      <Ellipse cx="38" cy="50" rx="7" ry={happy ? 4 : 7} fill="#1a0a00" />
      <Circle cx="40" cy={happy ? 49 : 48} r="2" fill="white" />
      <Ellipse cx="62" cy="50" rx="7" ry={happy ? 4 : 7} fill="#1a0a00" />
      <Circle cx="64" cy={happy ? 49 : 48} r="2" fill="white" />
      {/* Eyebrows */}
      <Path d={sad ? 'M 32 42 Q 38 45 44 43' : 'M 32 43 Q 38 39 44 42'} stroke="#8b4500" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Path d={sad ? 'M 56 43 Q 62 45 68 42' : 'M 56 42 Q 62 39 68 43'} stroke="#8b4500" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Nose - big dog nose */}
      <Ellipse cx="50" cy="60" rx="6" ry="4.5" fill="#1a0800" />
      <Circle cx="48" cy="59" r="1.5" fill="#3a2010" opacity={0.5} />
      {/* Mouth */}
      {isOpen ? (
        <G>
          <Path d="M 36 66 Q 50 78 64 66" fill="#8b1a00" stroke="#8b1a00" strokeWidth="1.5" strokeLinecap="round" />
          <Path d="M 38 67 Q 50 72 62 67 Q 62 75 50 76 Q 38 75 38 67 Z" fill="#f472b6" opacity={0.85} />
          {/* Tongue */}
          <Ellipse cx="50" cy="74" rx="7" ry="5" fill="#f472b6" />
        </G>
      ) : (
        <G>
          <Path d="M 50 64 L 50 68" stroke="#1a0800" strokeWidth="1.5" strokeLinecap="round" />
          <Path d={happy ? 'M 36 68 Q 50 78 64 68' : sad ? 'M 38 70 Q 50 66 62 70' : 'M 38 68 Q 50 73 62 68'}
            stroke="#8b1a00" strokeWidth="2" fill="none" strokeLinecap="round" />
        </G>
      )}
      {/* Cheek spots */}
      <Ellipse cx="31" cy="60" rx="6" ry="4" fill="#e88040" opacity={happy ? 0.6 : 0.3} />
      <Ellipse cx="69" cy="60" rx="6" ry="4" fill="#e88040" opacity={happy ? 0.6 : 0.3} />
      {/* Paws */}
      <Circle cx="28" cy="112" r="8" fill="#e89a20" />
      <Circle cx="72" cy="112" r="8" fill="#e89a20" />
      {/* Celebration stars */}
      {state === 'celebrating' && (
        <G>
          <Path d="M 10 25 L 12 20 L 14 25 L 9 22 L 15 22 Z" fill="#ffd700" />
          <Path d="M 87 18 L 89 13 L 91 18 L 86 15 L 92 15 Z" fill="#ffd700" />
        </G>
      )}
    </Svg>
  );
}

export function Sensei({ state, phonemes = [], speakingStartedAt = null }: Props) {
  const { character } = useSettings();
  const floatAnim = useRef(new Animated.Value(0)).current;
  const blinkScale = useRef(new Animated.Value(1)).current;
  const [currentMouth, setCurrentMouth] = useState('closed');

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    ).start();
  }, [floatAnim]);

  useEffect(() => {
    const doBlink = () => {
      Animated.sequence([
        Animated.timing(blinkScale, { toValue: 0.05, duration: 80, useNativeDriver: true }),
        Animated.timing(blinkScale, { toValue: 1, duration: 80, useNativeDriver: true }),
      ]).start();
    };
    const id = setInterval(doBlink, 3000 + Math.random() * 2000);
    return () => clearInterval(id);
  }, [blinkScale]);

  useEffect(() => {
    if (state !== 'speaking' || phonemes.length === 0 || !speakingStartedAt) {
      setCurrentMouth('closed'); return;
    }
    const id = setInterval(() => {
      setCurrentMouth(mouthAt(phonemes, Date.now() - speakingStartedAt!));
    }, 40);
    return () => clearInterval(id);
  }, [state, phonemes, speakingStartedAt]);

  const translateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });

  const avatarProps = { state, mouth: currentMouth };
  const AvatarNode =
    character === 'shiba' ? <ShibaAvatar {...avatarProps} /> :
    character === 'strict' ? <StrictAvatar {...avatarProps} /> :
    <KawaiiAvatar {...avatarProps} />;

  // Character label colours
  const labelColor =
    character === 'shiba' ? '#fbbf24' :
    character === 'strict' ? '#a78bfa' :
    '#f472b6';

  return (
    <View style={[styles.wrap, { backgroundColor: BG[state] }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        {AvatarNode}
      </Animated.View>
      <Text style={[styles.label, { color: labelColor }]}>{LABEL[state]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 4, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
});
