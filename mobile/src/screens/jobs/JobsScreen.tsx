import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Searchbar } from 'react-native-paper';
import { spacing } from '../../utils/theme';

const JobsScreen = () => {
  const [searchQuery, setSearchQuery] = React.useState('');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium">Find Jobs</Text>
      </View>

      <Searchbar
        placeholder="Search jobs..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchBar}
      />

      <View style={styles.emptyState}>
        <Text variant="bodyLarge" style={styles.emptyText}>
          Job search coming soon!
        </Text>
        <Text variant="bodyMedium" style={styles.emptySubtext}>
          We're building the job aggregation system.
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
  searchBar: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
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

export default JobsScreen;
