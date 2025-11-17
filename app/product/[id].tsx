import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  getProductById,
  getStockRecordsByProductId,
  getSalesByProductId,
} from '@/lib/db-queries';
import type { Product, StockRecord } from '@/db/schema';

export default function ViewProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [stockRecords, setStockRecords] = useState<StockRecord[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'stock' | 'sales'>('stock');

  useEffect(() => {
    if (id) {
      loadProductData();
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (id) {
        loadProductData();
      }
    }, [id])
  );

  const loadProductData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const productId = parseInt(id);
      const [productData, stockData, salesData] = await Promise.all([
        getProductById(productId),
        getStockRecordsByProductId(productId),
        getSalesByProductId(productId),
      ]);

      setProduct(productData);
      setStockRecords(stockData);
      setSales(salesData);
    } catch (error) {
      console.error('Error loading product data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProductData();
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

  if (!product) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Product not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.productHeader}>
          <View>
            <ThemedText type="title" style={styles.productCode}>
              {product.colorCode}
              {product.color && ` - ${product.color}`} - {product.thickness}
            </ThemedText>
          </View>
          <ThemedView
            style={[
              styles.stockBadge,
              product.stockCount === 0 && styles.stockBadgeEmpty,
            ]}>
            <ThemedText
              type="defaultSemiBold"
              style={[
                styles.stockText,
                product.stockCount === 0 && styles.stockTextEmpty,
              ]}>
              {product.stockCount} in stock
            </ThemedText>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.productDetails}>
          <ThemedText type="default" style={styles.detailItem}>
            Thickness: {product.thickness}
          </ThemedText>
          {product.weight && (
            <ThemedText type="default" style={styles.detailItem}>
              Weight: {product.weight}g
            </ThemedText>
          )}
        </ThemedView>

        <TouchableOpacity
          style={styles.addStockButton}
          onPress={() =>
            router.push({
              pathname: '/new-stock-record',
              params: { productId: id },
            })
          }
          activeOpacity={0.7}>
          <ThemedText type="defaultSemiBold" style={styles.addStockButtonText}>
            + Add Stock Record
          </ThemedText>
        </TouchableOpacity>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'stock' && styles.tabActive]}
            onPress={() => setActiveTab('stock')}
            activeOpacity={0.7}>
            <ThemedText
              type="defaultSemiBold"
              style={[
                styles.tabText,
                activeTab === 'stock' && styles.tabTextActive,
              ]}>
              Stock History
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'sales' && styles.tabActive]}
            onPress={() => setActiveTab('sales')}
            activeOpacity={0.7}>
            <ThemedText
              type="defaultSemiBold"
              style={[
                styles.tabText,
                activeTab === 'sales' && styles.tabTextActive,
              ]}>
              Sales History
            </ThemedText>
          </TouchableOpacity>
        </View>

        {activeTab === 'stock' ? (
          <View style={styles.historyList}>
            {stockRecords.length === 0 ? (
              <ThemedView style={styles.emptyContainer}>
                <ThemedText type="default" style={styles.emptyText}>
                  No stock records yet.
                </ThemedText>
              </ThemedView>
            ) : (
              stockRecords.map((record) => (
                <ThemedView key={record.id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <ThemedText type="defaultSemiBold" style={styles.historyTitle}>
                      Batch: {record.batch}
                    </ThemedText>
                    <ThemedText type="defaultSemiBold" style={styles.historyValue}>
                      Qty: {record.qty}
                    </ThemedText>
                  </View>
                  <View style={styles.historyDetails}>
                    <ThemedText type="default" style={styles.historyDetail}>
                      Cost: {formatCurrency(record.cost)}
                    </ThemedText>
                    <ThemedText type="default" style={styles.historyDetail}>
                      Price: {formatCurrency(record.price)}
                    </ThemedText>
                  </View>
                  <ThemedText type="default" style={styles.historyDate}>
                    {formatDate(record.createdAt as number)}
                  </ThemedText>
                </ThemedView>
              ))
            )}
          </View>
        ) : (
          <View style={styles.historyList}>
            {sales.length === 0 ? (
              <ThemedView style={styles.emptyContainer}>
                <ThemedText type="default" style={styles.emptyText}>
                  No sales yet.
                </ThemedText>
              </ThemedView>
            ) : (
              sales.map((sale) => (
                <ThemedView key={sale.sale.id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <ThemedText type="defaultSemiBold" style={styles.historyTitle}>
                      Sale #{sale.sale.id}
                    </ThemedText>
                    <ThemedText type="defaultSemiBold" style={styles.historyValue}>
                      {formatCurrency(sale.saleItem.qty * sale.saleItem.price)}
                    </ThemedText>
                  </View>
                  <View style={styles.historyDetails}>
                    <ThemedText type="default" style={styles.historyDetail}>
                      Qty: {sale.saleItem.qty}
                    </ThemedText>
                    <ThemedText type="default" style={styles.historyDetail}>
                      Price: {formatCurrency(sale.saleItem.price)}
                    </ThemedText>
                  </View>
                  <ThemedText type="default" style={styles.historyDate}>
                    {formatDate(sale.sale.createdAt as number)}
                  </ThemedText>
                </ThemedView>
              ))
            )}
          </View>
        )}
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
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  productCode: {
    fontSize: 24,
  },
  productColor: {
    marginTop: 4,
    opacity: 0.8,
  },
  stockBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  stockBadgeEmpty: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  stockText: {
    fontSize: 14,
    color: '#22c55e',
  },
  stockTextEmpty: {
    color: '#ef4444',
  },
  productDetails: {
    gap: 8,
    marginBottom: 8,
  },
  detailItem: {
    fontSize: 14,
    opacity: 0.8,
  },
  addStockButton: {
    backgroundColor: '#0a7ea4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  addStockButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  tab: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#0a7ea4',
  },
  tabText: {
    fontSize: 14,
    opacity: 0.8,
  },
  tabTextActive: {
    color: '#fff',
    opacity: 1,
  },
  historyList: {
    gap: 12,
    marginTop: 8,
  },
  historyCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(10, 126, 164, 0.2)',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyTitle: {
    fontSize: 16,
  },
  historyValue: {
    fontSize: 16,
    color: '#0a7ea4',
  },
  historyDetails: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  historyDetail: {
    fontSize: 14,
    opacity: 0.8,
  },
  historyDate: {
    fontSize: 12,
    opacity: 0.6,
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
