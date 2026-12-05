import { useState } from 'react';
import { Alert, Modal, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '../constants/theme';
import { type Reason, REPORT_REASONS, type ReportTarget, sendReport } from '../lib/safety';
import { Button } from './Button';
import { Chips } from './Chips';
import { Message } from './Message';

type Props = { userId: string; target: ReportTarget | null; onClose: () => void };

// Reason choices only, no typing, so there is no keyboard to avoid.
export function ReportSheet({ userId, target, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<Reason>('spam');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setError(null);
    onClose();
  }

  async function submit() {
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await sendReport(userId, target, reason);
      close();
      Alert.alert('Report sent', 'Thank you. We will review it.');
    } catch {
      setError('Could not send the report. Try again.');
    }
    setBusy(false);
  }

  return (
    <Modal visible={!!target} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: space.md + insets.bottom }]}>
          <Text style={styles.title} accessibilityRole="header">
            Report {target && 'message_id' in target ? 'message' : 'activity'}
          </Text>
          <Chips value={reason} onChange={setReason} options={[...REPORT_REASONS]} />
          <Message text={error} error />
          <Button title="Send report" onPress={submit} loading={busy} />
          <Button variant="link" title="Cancel" onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: colors.background,
    padding: space.md,
    gap: space.sm,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
});
