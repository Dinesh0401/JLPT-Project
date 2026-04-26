import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Sensei } from '../../components/Sensei';
import { MicButton } from '../../components/MicButton';
import { LiveTranscript } from '../../components/LiveTranscript';
import { AgentReply } from '../../components/AgentReply';
import { useVoiceSession } from '../../hooks/useVoiceSession';

export default function AgentScreen() {
  const { connected, sensei, turn, phonemes, recording, startTurn, endTurn } =
    useVoiceSession();
  const [speakingStart, setSpeakingStart] = useState<number | null>(null);
  const prevSensei = useRef(sensei);

  useEffect(() => {
    if (sensei === 'speaking' && prevSensei.current !== 'speaking') {
      setSpeakingStart(Date.now());
    } else if (sensei !== 'speaking') {
      setSpeakingStart(null);
    }
    prevSensei.current = sensei;
  }, [sensei]);

  return (
    <SafeAreaView style={styles.wrap}>
      <View style={{ flex: 0.5 }}>
        <Sensei
          state={sensei}
          phonemes={phonemes}
          speakingStartedAt={speakingStart}
        />
      </View>
      <ScrollView style={{ flex: 0.5 }} contentContainerStyle={{ paddingBottom: 12 }}>
        <Text style={styles.status}>
          {connected ? '● 接続中' : '○ Disconnected'}
        </Text>
        <LiveTranscript text={turn.userText} reading={turn.userReading} />
        <AgentReply
          jp={turn.agentJp}
          reading={turn.agentReading}
          tanglish={turn.agentTanglish}
          correction={turn.correction}
        />
      </ScrollView>
      <MicButton recording={recording} onStart={startTurn} onStop={endTurn} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  status: { textAlign: 'center', color: '#999', padding: 4, fontSize: 12 },
});
