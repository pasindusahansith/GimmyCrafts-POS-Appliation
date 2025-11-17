import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import {
  getAllProducts,
  getAllSales,
  getLastMonthExpenses,
  getLastMonthProfit,
  getPreviousMonthExpenses,
  getPreviousMonthProfit,
  getThisMonthExpenses,
  getThisMonthProfit,
  getThisMonthRevenue,
  getThisMonthSaleCount,
} from "@/lib/db-queries";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from "react-native";
import { LineChart } from "react-native-gifted-charts";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [revenue, setRevenue] = useState<number>(0);
  const [lastMonthExpenses, setLastMonthExpenses] = useState<number>(0);
  const [previousMonthExpenses, setPreviousMonthExpenses] = useState<number>(0);
  const [expenses, setExpenses] = useState<number>(0);
  const [lastMonthProfit, setLastMonthProfit] = useState<number>(0);
  const [previousMonthProfit, setPreviousMonthProfit] = useState<number>(0);
  const [profit, setProfit] = useState<number>(0);
  const [saleCount, setSaleCount] = useState<number>(0);
  const [totalSales, setTotalSales] = useState<number>(0);
  const [totalProducts, setTotalProducts] = useState<number>(0);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [])
  );

  const loadReports = async () => {
    try {
      setLoading(true);
      const [
        profitData,
        lastMonthProfitData,
        previousMonthProfitData,
        saleCountData,
        salesData,
        productsData,
        expensesData,
        lastMonthExpensesData,
        previousMonthExpensesData,
        revenueData,
      ] = await Promise.all([
        getThisMonthProfit(),
        getLastMonthProfit(),
        getPreviousMonthProfit(),
        getThisMonthSaleCount(),
        getAllSales(),
        getAllProducts(),
        getThisMonthExpenses(),
        getLastMonthExpenses(),
        getPreviousMonthExpenses(),
        getThisMonthRevenue(),
      ]);

      setProfit(profitData);
      setRevenue(revenueData);
      setLastMonthProfit(lastMonthProfitData);
      setPreviousMonthProfit(previousMonthProfitData);
      setExpenses(expensesData);
      setLastMonthExpenses(lastMonthExpensesData);
      setPreviousMonthExpenses(previousMonthExpensesData);
      setSaleCount(saleCountData);
      setTotalSales(salesData.length);
      setTotalProducts(productsData.length);
    } catch (error) {
      console.error("Error loading reports:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
    }).format(amount);
  };

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <ActivityIndicator size="large" style={styles.loader} />
      </ThemedView>
    );
  }

  const monthLabels = [
    new Date(
      new Date().getFullYear(),
      new Date().getMonth() - 2,
      1
    ).toLocaleDateString("en-LK", { month: "short" }),
    new Date(
      new Date().getFullYear(),
      new Date().getMonth() - 1,
      1
    ).toLocaleDateString("en-LK", { month: "short" }),
    new Date().toLocaleDateString("en-LK", { month: "short" }),
  ];

  const chartExpenseLine = [
    {
      value: previousMonthExpenses,
      label: monthLabels[0],
    },
    {
      value: lastMonthExpenses,
      label: monthLabels[1],
    },
    {
      value: expenses,
      label: monthLabels[2],
    },
  ];
  const chartProfitLine = [
    {
      value: previousMonthProfit,
      label: monthLabels[0],
    },
    {
      value: lastMonthProfit,
      label: monthLabels[1],
    },
    {
      value: profit,
      label: monthLabels[2],
    },
  ];
  const LEGEND = [
    { color: "red", label: "Expenses" },
    { color: "green", label: "Profit" },
  ];

  const maxValue = Math.max(
    ...chartExpenseLine.map((d) => d.value),
    ...chartProfitLine.map((d) => d.value)
  );
  const roundedMax = Math.ceil((Math.ceil(maxValue/5000)*5000)/5);

  return (
    <ScrollView
      style={styles.scrollView}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <ThemedText type="title" style={styles.title}>
          Reports
        </ThemedText>

        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            This Month
          </ThemedText>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Revenue
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {formatCurrency(revenue)}
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Expenses
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {formatCurrency(expenses)}
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Profit
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {formatCurrency(profit)}
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Sales Count
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {saleCount}
            </ThemedText>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Overall Statistics
          </ThemedText>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Total Sales
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {totalSales}
            </ThemedText>
          </ThemedView>

          <ThemedView style={styles.statCard}>
            <ThemedText type="default" style={styles.statLabel}>
              Total Products
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.statValue}>
              {totalProducts}
            </ThemedText>
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.chartPlaceholder}>
          {/* <ThemedText type="default" style={styles.chartPlaceholderText}>
            Charts and advanced analytics coming soon...
          </ThemedText> */}
          <LineChart
            areaChart
            isAnimated
            curved
            data={chartExpenseLine}
            data2={chartProfitLine}
            height={250}
            // showVerticalLines
            spacing={100}
            // initialSpacing={0}
            endSpacing={0}
            width={240}
            color1="red"
            color2="green"
            textColor1="red"
            textColor2="green"
            // hideDataPoints
            dataPointsColor1="red"
            dataPointsColor2="green"
            startFillColor1="red"
            startFillColor2="green"
            startOpacity={0.8}
            endOpacity={0.3}
            noOfSections={5}
            stepValue={roundedMax}
            yAxisLabelWidth={50}
          />
          <ThemedView style={styles.legendContainer}>
            {LEGEND.map((item) => (
              <ThemedView key={item.label} style={styles.legendItem}>
                <ThemedView
                  style={[styles.colorBox, { backgroundColor: item.color }]}
                />
                <ThemedText>{item.label}</ThemedText>
              </ThemedView>
            ))}
          </ThemedView>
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
  title: {
    marginBottom: 8,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  statCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.2)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: {
    fontSize: 16,
    opacity: 0.8,
  },
  statValue: {
    fontSize: 20,
    color: "#0a7ea4",
  },
  chartPlaceholder: {
    paddingBlock: 16,
    paddingBottom: 12,
    paddingInline: 8,
    borderRadius: 12,
    backgroundColor: "rgba(10, 126, 164, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.1)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
  },
  chartPlaceholderText: {
    textAlign: "center",
    opacity: 0.6,
  },
  loader: {
    marginTop: 50,
  },
  legendContainer: {
    flexDirection: "row",
    marginTop: 16,
    backgroundColor: "transparent",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    backgroundColor: "transparent",
  },
  colorBox: {
    width: 12,
    height: 12,
    marginRight: 4,
  },
});
