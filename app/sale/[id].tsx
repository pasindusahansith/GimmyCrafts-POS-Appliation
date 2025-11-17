import {
  StyleSheet,
  ScrollView,
  View,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAllSales, getSaleItemsBySaleId } from '@/lib/db-queries';
import type { Sale } from '@/db/schema';

export default function SaleDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [sale, setSale] = useState<Sale | null>(null);
  const [saleItems, setSaleItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (id) {
      loadSaleData();
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (id) {
        loadSaleData();
      }
    }, [id])
  );

  const loadSaleData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const saleId = parseInt(id);
      
      // Get sale details
      const sales = await getAllSales();
      const saleData = sales.find((s) => s.id === saleId);
      
      if (saleData) {
        setSale(saleData);
        // Get sale items
        const items = await getSaleItemsBySaleId(saleId);
        setSaleItems(items);
      }
    } catch (error) {
      console.error('Error loading sale data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSaleData();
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
      month: 'long',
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

  if (!sale) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Sale not found</ThemedText>
      </ThemedView>
    );
  }

  const grandTotal = saleItems.reduce(
    (sum, item) => sum + item.saleItem.qty * item.saleItem.price,
    0
  );

  return (
    <ScrollView
      style={styles.scrollView}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <ThemedView style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Sale #{sale.id}
          </ThemedText>
          <ThemedText type="default" style={styles.date}>
            {formatDate(sale.createdAt as number)}
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Order Items
          </ThemedText>
          
          {saleItems.length === 0 ? (
            <ThemedView style={styles.emptyContainer}>
              <ThemedText type="default" style={styles.emptyText}>
                No items in this sale.
              </ThemedText>
            </ThemedView>
          ) : (
            <View style={styles.itemsList}>
              {saleItems.map((item) => (
                <ThemedView key={item.saleItem.id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <ThemedText type="defaultSemiBold" style={styles.itemProduct}>
                      {item.product.colorCode}
                      {item.product.color && ` - ${item.product.color}`} - {item.product.thickness}
                    </ThemedText>
                    <ThemedText type="defaultSemiBold" style={styles.itemTotal}>
                      {formatCurrency(item.saleItem.qty * item.saleItem.price)}
                    </ThemedText>
                  </View>
                  <View style={styles.itemDetails}>
                    <ThemedText type="default" style={styles.itemDetail}>
                      Quantity: {item.saleItem.qty}
                    </ThemedText>
                    <ThemedText type="default" style={styles.itemDetail}>
                      Price: {formatCurrency(item.saleItem.price)} each
                    </ThemedText>
                  </View>
                </ThemedView>
              ))}
            </View>
          )}
        </ThemedView>

        <ThemedView style={styles.totalCard}>
          <View style={styles.totalRow}>
            <ThemedText type="defaultSemiBold" style={styles.totalLabel}>
              Grand Total:
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.totalAmount}>
              {formatCurrency(grandTotal)}
            </ThemedText>
          </View>
          <ThemedText type="default" style={styles.totalItems}>
            {saleItems.length} item{saleItems.length !== 1 ? 's' : ''}
          </ThemedText>
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    gap: 24,
  },
  header: {
    marginBottom: 8,
  },
  title: {
    marginBottom: 8,
  },
  date: {
    fontSize: 14,
    opacity: 0.7,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  itemsList: {
    gap: 12,
  },
  itemCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemProduct: {
    fontSize: 16,
    flex: 1,
  },
  itemTotal: {
    fontSize: 16,
    color: '#0a7ea4',
  },
  itemDetails: {
    flexDirection: 'row',
    gap: 16,
  },
  itemDetail: {
    fontSize: 14,
    opacity: 0.8,
  },
  totalCard: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: '#0a7ea4',
    marginTop: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 18,
    color: '#fff',
  },
  totalAmount: {
    fontSize: 24,
    color: '#fff',
  },
  totalItems: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
  },
  loader: {
    marginTop: 50,
  },
});

