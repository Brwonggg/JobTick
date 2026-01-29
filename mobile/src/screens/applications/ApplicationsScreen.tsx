import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { spacing } from '../../utils/theme';

const ApplicationsScreen = () => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium">My Applications</Text>
      </View>

      <View style={styles.emptyState}>
        <Text variant="bodyLarge" style={styles.emptyText}>
          No applications yet
        </Text>
        <Text variant="bodyMedium" style={styles.emptySubtext}>
          Start applying to jobs to track your progress here
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    textAlign: 'center',
    color: '#64748B',
  },
});

export default ApplicationsScreen;
