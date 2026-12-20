import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Artwork, fetchArtworks } from '../api/client';
import { MuseumFilter } from '../components/MuseumFilter';
import { ArtworkCard } from '../components/ArtworkCard';
import { colors } from '../theme/colors';
import { RootStackParamList } from '../navigation/types';

const MUSEUMS = ['All', 'The Met', 'AIC', 'Smithsonian'] as const;
const MEDIUMS = ['All', 'Painting', 'Sculpture', 'Drawing', 'Print'] as const;

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const SearchScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [query, setQuery] = useState('');
  const [selectedMuseum, setSelectedMuseum] = useState<string>('All');
  const [selectedMedium, setSelectedMedium] = useState<string>('All');
  const [results, setResults] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const page = await fetchArtworks({ q: q.trim() || 'painting', limit: 24 });
      setResults(page.items);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(query), 400);
    return () => clearTimeout(t);
  }, [query, runSearch]);

  const filtered = results.filter((item) => {
    const matchesMuseum =
      selectedMuseum === 'All' ||
      (item.museum || '').toLowerCase().includes(selectedMuseum.toLowerCase());
    const matchesMedium =
      selectedMedium === 'All' ||
      (item.medium || '').toLowerCase().includes(selectedMedium.toLowerCase());
    return matchesMuseum && matchesMedium;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.searchHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.inputWrapper}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search artworks, artists…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.filters}>
        <MuseumFilter options={MUSEUMS} selected={selectedMuseum} onSelect={setSelectedMuseum} />
        <MuseumFilter options={MEDIUMS} selected={selectedMedium} onSelect={setSelectedMedium} />
      </View>

      {loading && results.length === 0 ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={colors.accentGold} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ArtworkCard
              artwork={item as any}
              style={styles.card}
              onPress={(artwork) => navigation.navigate('ArtworkDetail', { artwork })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={32} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No matching artworks</Text>
              <Text style={styles.emptySub}>Try a different search or clear the filters.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  backBtn: { padding: 4 },
  inputWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, height: 42, gap: 8 },
  input: { flex: 1, color: colors.textPrimary, fontSize: 14 },
  filters: { gap: 10, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  grid: { padding: 16, paddingBottom: 40 },
  row: { gap: 12, marginBottom: 12 },
  card: { flex: 1 },
  emptyState: { paddingTop: 80, alignItems: 'center', gap: 8 },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '500' },
  emptySub: { color: colors.textSecondary, fontSize: 13, textAlign: 'center' },
});