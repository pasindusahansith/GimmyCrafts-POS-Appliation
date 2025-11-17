import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { Product } from '@/db/schema';
import {
  getLowStockProducts,
  getMostSoldItemThisMonth,
  getThisMonthProfit,
  getThisMonthSaleCount,
  getTotalStockQty,
} from '@/lib/db-queries';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [profit, setProfit] = useState<number | null>(null);
  const [saleCount, setSaleCount] = useState<number | null>(null);
  const [stockQty, setStockQty] = useState<number | null>(null);
  const [mostSoldItem, setMostSoldItem] = useState<{
    productId: number;
    colorCode: string;
    color: string | null;
    thickness: string;
    totalQty: number;
  } | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [])
  );

  const loadDashboardData = async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const [profitData, saleCountData, stockQtyData, mostSoldData, lowStockData] = await Promise.all([
        getThisMonthProfit(),
        getThisMonthSaleCount(),
        getTotalStockQty(),
        getMostSoldItemThisMonth(),
        getLowStockProducts(),
      ]);

      setProfit(profitData);
      setSaleCount(saleCountData);
      setStockQty(stockQtyData);
      setMostSoldItem(mostSoldData);
      setLowStockProducts(lowStockData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    loadDashboardData(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
    }).format(amount);
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" style={styles.loader} />
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <ThemedText type="title" style={styles.title}>
          Dashboard
        </ThemedText>

        <ThemedView style={styles.card}>
          <ThemedText type="subtitle" style={styles.cardTitle}>
            This Month's Profit
          </ThemedText>
          <ThemedText type="defaultSemiBold" style={styles.cardValue}>
            {profit !== null ? formatCurrency(profit) : 'Rs 0.00'}
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.card}>
          <ThemedText type="subtitle" style={styles.cardTitle}>
            This Month's Sales
          </ThemedText>
          <ThemedText type="defaultSemiBold" style={styles.cardValue}>
            {saleCount !== null ? saleCount : 0}
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.card}>
          <ThemedText type="subtitle" style={styles.cardTitle}>
            Total Stock Quantity
          </ThemedText>
          <ThemedText type="defaultSemiBold" style={styles.cardValue}>
            {stockQty !== null ? stockQty : 0}
          </ThemedText>
        </ThemedView>

        {mostSoldItem && (
          <ThemedView style={styles.card}>
            <ThemedText type="subtitle" style={styles.cardTitle}>
              Most Sold Item (This Month)
            </ThemedText>
            <ThemedText type="default" style={styles.cardValue}>
              {mostSoldItem.colorCode}
              {mostSoldItem.color && ` - ${mostSoldItem.color}`} - {mostSoldItem.thickness}
            </ThemedText>
            <ThemedText type="default" style={styles.cardSubtext}>
              Quantity: {mostSoldItem.totalQty}
            </ThemedText>
          </ThemedView>
        )}

        
          <ThemedView style={styles.card}>
            <ThemedText type="subtitle" style={styles.cardTitle}>
              Low Stock Products ({lowStockProducts.length})
            </ThemedText>
            {lowStockProducts.length > 0 ? lowStockProducts.slice(0, 5).map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.lowStockItem}
                onPress={() => router.push(`/product/${product.id}`)}
                activeOpacity={0.7}>
                <ThemedView style={styles.lowStockItemContent}>
                  <ThemedText type="defaultSemiBold" style={styles.lowStockItemCode}>
                    {product.colorCode}
                    {product.color && ` - ${product.color}`} - {product.thickness}
                  </ThemedText>
                  <ThemedView
                    style={[
                      styles.lowStockBadge,
                      product.stockCount === 0 && styles.lowStockBadgeEmpty,
                    ]}>
                    <ThemedText
                      type="default"
                      style={[
                        styles.lowStockBadgeText,
                        product.stockCount === 0 && styles.lowStockBadgeTextEmpty,
                      ]}>
                      {product.stockCount} left
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
              </TouchableOpacity>
            )): <ThemedText type="default" style={styles.lowStockMore}>No low stock products</ThemedText>}
            {lowStockProducts.length > 5 && (
              <ThemedText type="default" style={styles.lowStockMore}>
                +{lowStockProducts.length - 5} more products
              </ThemedText>
            )}
          </ThemedView>
        

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.push('/new-sale')}
          activeOpacity={0.7}>
          <ThemedText type="defaultSemiBold" style={styles.buttonText}>
            Place New Sale
          </ThemedText>
        </TouchableOpacity>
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
    gap: 16,
  },
  title: {
    marginBottom: 8,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
  },
  cardTitle: {
    marginBottom: 8,
    opacity: 0.8,
  },
  cardValue: {
    fontSize: 24,
  },
  cardSubtext: {
    marginTop: 4,
    opacity: 0.7,
  },
  lowStockItem: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(10, 126, 164, 0.1)',
  },
  lowStockItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lowStockItemCode: {
    flex: 1,
    fontSize: 14,
  },
  lowStockBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lowStockBadgeEmpty: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
  },
  lowStockBadgeText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
  },
  lowStockBadgeTextEmpty: {
    color: '#dc2626',
  },
  lowStockMore: {
    marginTop: 12,
    fontSize: 12,
    opacity: 0.6,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
  },
  loader: {
    marginTop: 50,
  },
});
