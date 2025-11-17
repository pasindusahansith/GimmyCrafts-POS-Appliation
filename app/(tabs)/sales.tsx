import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAllSales, getSaleItemsBySaleId } from '@/lib/db-queries';
import type { Sale } from '@/db/schema';

export default function SalesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [sales, setSales] = useState<Sale[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [saleTotals, setSaleTotals] = useState<Record<number, number>>({});

  useFocusEffect(
    useCallback(() => {
      loadSales();
    }, [])
  );

  useEffect(() => {
    filterSales();
  }, [searchQuery, sales]);

  const loadSales = async () => {
    try {
      setLoading(true);
      const data = await getAllSales();
      setSales(data);
      
      // Calculate totals for each sale
      const totals: Record<number, number> = {};
      for (const sale of data) {
        const items = await getSaleItemsBySaleId(sale.id!);
        const total = items.reduce((sum, item) => sum + item.saleItem.qty * item.saleItem.price, 0);
        totals[sale.id!] = total;
      }
      setSaleTotals(totals);
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterSales = () => {
    if (!searchQuery.trim()) {
      setFilteredSales(sales);
      return;
    }

    // Filter by sale ID or date
    const query = searchQuery.toLowerCase();
    const filtered = sales.filter((sale) => {
      const saleId = sale.id?.toString().toLowerCase() || '';
      const date = new Date((sale.createdAt as number) * 1000).toLocaleDateString().toLowerCase();
      return saleId.includes(query) || date.includes(query);
    });
    setFilteredSales(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSales();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
    }).format(amount);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" style={styles.loader} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <ThemedText type="title" style={styles.title}>
          Sales
        </ThemedText>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/new-sale')}
          activeOpacity={0.7}>
          <ThemedText type="defaultSemiBold" style={styles.addButtonText}>
            + New Sale
          </ThemedText>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by ID or date..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {filteredSales.length === 0 ? (
          <ThemedView style={styles.emptyContainer}>
            <ThemedText type="default" style={styles.emptyText}>
              {searchQuery ? 'No sales found.' : 'No sales yet. Create your first sale!'}
            </ThemedText>
          </ThemedView>
        ) : (
          <View style={styles.salesList}>
            {filteredSales.map((sale) => (
              <TouchableOpacity
                key={sale.id}
                style={styles.saleCard}
                onPress={() => router.push(`/sale/${sale.id}`)}
                activeOpacity={0.7}>
                <View style={styles.saleHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.saleId}>
                    Sale #{sale.id}
                  </ThemedText>
                  <ThemedText type="defaultSemiBold" style={styles.saleTotal}>
                    {formatCurrency(saleTotals[sale.id!] || 0)}
                  </ThemedText>
                </View>
                <ThemedText type="default" style={styles.saleDate}>
                  {formatDate(sale.createdAt as number)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 12,
  },
  title: {
    flex: 1,
  },
  addButton: {
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  searchInput: {
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#11181C',
  },
  scrollView: {
    flex: 1,
  },
  salesList: {
    padding: 20,
    gap: 12,
  },
  saleCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  saleId: {
    fontSize: 16,
  },
  saleTotal: {
    fontSize: 18,
    color: '#0a7ea4',
  },
  saleDate: {
    fontSize: 12,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
  },
  loader: {
    marginTop: 50,
  },
});
