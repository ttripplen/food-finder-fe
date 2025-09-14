import { API_URL } from '@env';
import React, { useState, useEffect, JSX } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    Dimensions,
    RefreshControl,
    TouchableOpacity,
    Image,
    Animated,
    Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';

const { width: screenWidth } = Dimensions.get('window');

// 2. Cập nhật tất cả interfaces
interface QuickStats {
    totalRestaurants: number;
    todayAdded: number;
    monthAdded: number;
    recentReviews: number;
}

interface TopRestaurant {
    id: string;
    name: string;
    rating: number;
    reviewCount: number;
    image: string;
}

interface Review {
    id: string;
    restaurantName: string;
    rating: number;
    comment: string;
    hasImage: boolean;
    date: string;
    userAvatar: string;
    reviewImage?: string;
}

interface ChartData {
    visits: number[];
    userActivity: number[];
    labels: string[];
}

interface RatingDistributionItem {
    rating: number;
    count: number;
    percentage: number;
}

interface RatingDistribution {
    data: RatingDistributionItem[];
    totalReviews: number;
}

interface GrowthTrend {
    labels: string[];
    data: number[];
    totalGrowth: number;
}

interface DashboardData {
    quickStats: QuickStats;
    topRestaurants: TopRestaurant[];
    recentReviews: Review[];
    chartData: ChartData;
    ratingDistribution: RatingDistribution;
    growthTrend: GrowthTrend;
    userGrowthTrend: UserGrowthTrend;
    userRoleDistribution: UserRoleDistribution;
    userStats: UserStats;
}

interface UserStats {
    totalUsers: number;
    newUsersToday: number;
    newUsersThisMonth: number;
    activeUsers: number;
    totalLogins: number;
}

interface UserGrowthTrend {
    labels: string[];
    data: number[];
    totalGrowth: number;
}

interface UserRoleDistributionItem {
    role: string;
    count: number;
    totalLogins: number;
    percentage: number;
}

interface UserRoleDistribution {
    data: UserRoleDistributionItem[];
    totalUsers: number;
}

const DashboardAdmin: React.FC = ({ navigation }: any) => {
    const handleLogout = () => {
        Alert.alert(
            "Xác nhận đăng xuất",
            "Bạn có chắc chắn muốn đăng xuất không?",
            [
                {
                    text: "Hủy",
                    style: "cancel"
                },
                {
                    text: "Đăng xuất",
                    style: "destructive",
                    onPress: () => {
                        navigation.navigate("Login");
                    }
                }
            ]
        );
    };
    // 3. Tất cả state hooks (đặt cùng một chỗ)
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [animatedValue] = useState(new Animated.Value(0));

    const [quickStats, setQuickStats] = useState<QuickStats>({
        totalRestaurants: 0,
        todayAdded: 0,
        monthAdded: 0,
        recentReviews: 0,
    });

    const [topRestaurants, setTopRestaurants] = useState<TopRestaurant[]>([]);
    const [recentReviews, setRecentReviews] = useState<Review[]>([]);
    const [chartData, setChartData] = useState<ChartData>({
        visits: [],
        userActivity: [],
        labels: [],
    });

    const [ratingDistribution, setRatingDistribution] = useState<RatingDistribution>({
        data: [],
        totalReviews: 0,
    });

    const [growthTrend, setGrowthTrend] = useState<GrowthTrend>({
        labels: [],
        data: [],
        totalGrowth: 0,
    });

    const [userStats, setUserStats] = useState<UserStats>({
        totalUsers: 0,
        newUsersToday: 0,
        newUsersThisMonth: 0,
        activeUsers: 0,
        totalLogins: 0,
    });

    const [userGrowthTrend, setUserGrowthTrend] = useState<UserGrowthTrend>({
        labels: [],
        data: [],
        totalGrowth: 0,
    });

    const [userRoleDistribution, setUserRoleDistribution] = useState<UserRoleDistribution>({
        data: [],
        totalUsers: 0,
    });

    // 4. API Functions
    const fetchAllDashboardData = async () => {
        try {

            const response = await fetch(`${API_URL}/api/dashboard/all`);


            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data: DashboardData = await response.json();

            setQuickStats(data.quickStats);
            setTopRestaurants(data.topRestaurants);
            setRecentReviews(data.recentReviews);
            setChartData(data.chartData);

            if (data.ratingDistribution) {
                setRatingDistribution(data.ratingDistribution);
            }
            if (data.growthTrend) {
                setGrowthTrend(data.growthTrend);
            }

            // Thêm sau dòng setGrowthTrend(data.growthTrend);
            if (data.userStats) {
                setUserStats(data.userStats);
            }
            if (data.userGrowthTrend) {
                setUserGrowthTrend(data.userGrowthTrend);
            }
            if (data.userRoleDistribution) {
                setUserRoleDistribution(data.userRoleDistribution);
            }


        } catch (error) {
            console.error('❌ [FE] Lỗi khi fetch dashboard data:', error);
            Alert.alert('Lỗi', 'Không thể tải dữ liệu dashboard. Vui lòng thử lại.');
        }
    };

    // 5. Helper functions
    const getRatingColor = (rating: number): string => {
        const colors = {
            1: '#FF6B6B',
            2: '#FFA726',
            3: '#FFD54F',
            4: '#66BB6A',
            5: '#4CAF50'
        };
        return colors[rating as keyof typeof colors] || '#E0E0E0';
    };

    const getGrowthColor = (count: number, maxCount: number): string => {
        const percentage = maxCount > 0 ? (count / maxCount) : 0;
        if (percentage >= 0.8) return '#4CAF50';
        if (percentage >= 0.6) return '#66BB6A';
        if (percentage >= 0.4) return '#FFA726';
        if (percentage >= 0.2) return '#FF7043';
        return '#FF6B6B';
    };

    const renderStars = (rating: number) => {
        const stars: JSX.Element[] = [];
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 !== 0;

        for (let i = 0; i < fullStars; i++) {
            stars.push(
                <Text key={i} style={styles.star}>★</Text>
            );
        }

        if (hasHalfStar) {
            stars.push(
                <Text key="half" style={styles.star}>☆</Text>
            );
        }

        return stars;
    };

    // 6. Load initial data
    useEffect(() => {
        const loadDashboardData = async () => {
            setLoading(true);

            try {
                await fetchAllDashboardData();
            } catch (error) {
                console.error('❌ [FE] Lỗi khi load dashboard data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadDashboardData();
    }, []);

    // 7. Animation effect
    useEffect(() => {
        Animated.timing(animatedValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
        }).start();
    }, []);

    // 8. Pull to refresh
    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);

        try {
            await fetchAllDashboardData();
        } catch (error) {
            console.error('❌ [FE] Lỗi khi refresh:', error);
        } finally {
            setRefreshing(false);
        }
    }, []);

    // 9. Components
    const StatCard: React.FC<{ title: string; value: string | number; subtitle?: string; color: string }> = ({
        title,
        value,
        subtitle,
        color,
    }) => (
        <Animated.View
            style={[
                styles.statCard,
                {
                    borderLeftColor: color,
                    opacity: animatedValue,
                    transform: [{
                        translateY: animatedValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: [50, 0],
                        }),
                    }],
                }
            ]}
        >
            <Text style={styles.statTitle}>{title}</Text>
            <Text style={[styles.statValue, { color }]}>{value}</Text>
            {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
        </Animated.View>
    );

    const RatingDistributionChart: React.FC = () => (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Phân bố đánh giá ({ratingDistribution.totalReviews} đánh giá)</Text>
            <View style={styles.ratingBarsContainer}>
                {ratingDistribution.data.map((item) => (
                    <View key={item.rating} style={styles.ratingBarRow}>
                        <View style={styles.ratingLabel}>
                            <Text style={styles.ratingStars}>{'★'.repeat(item.rating)}</Text>
                            <Text style={styles.ratingNumber}>{item.rating}</Text>
                        </View>
                        <View style={styles.ratingBarContainer}>
                            <View
                                style={[
                                    styles.ratingBar,
                                    {
                                        width: `${item.percentage}%`,
                                        backgroundColor: getRatingColor(item.rating)
                                    }
                                ]}
                            />
                        </View>
                        <Text style={styles.ratingCount}>{item.count} ({item.percentage}%)</Text>
                    </View>
                ))}
            </View>
        </View>
    );

    const GrowthTrendChart: React.FC = () => (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Xu hướng tăng trưởng ({growthTrend.totalGrowth} quán trong 6 tháng)</Text>
            <View style={styles.growthChartContainer}>
                <View style={styles.growthBarsContainer}>
                    {growthTrend.data.map((count, index) => {
                        const maxCount = Math.max(...growthTrend.data);
                        const height = maxCount > 0 ? (count / maxCount) * 100 : 0;

                        return (
                            <View key={index} style={styles.growthBarColumn}>
                                <Text style={styles.growthBarValue}>{count}</Text>
                                <View style={styles.growthBarWrapper}>
                                    <View
                                        style={[
                                            styles.growthBar,
                                            {
                                                height: `${height}%`,
                                                backgroundColor: getGrowthColor(count, maxCount)
                                            }
                                        ]}
                                    />
                                </View>
                                <Text style={styles.growthBarLabel}>{growthTrend.labels[index]}</Text>
                            </View>
                        );
                    })}
                </View>
            </View>
        </View>
    );

    const UserStatsChart: React.FC = () => (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Thống kê người dùng</Text>
            <View style={styles.userStatsGrid}>
                <View style={[styles.userStatItem, { backgroundColor: '#E3F2FD' }]}>
                    <Text style={styles.userStatValue}>{userStats.totalUsers.toLocaleString()}</Text>
                    <Text style={styles.userStatLabel}>Tổng người dùng</Text>
                </View>
                <View style={[styles.userStatItem, { backgroundColor: '#E8F5E8' }]}>
                    <Text style={styles.userStatValue}>{userStats.newUsersToday}</Text>
                    <Text style={styles.userStatLabel}>Mới hôm nay</Text>
                </View>
                <View style={[styles.userStatItem, { backgroundColor: '#FFF3E0' }]}>
                    <Text style={styles.userStatValue}>{userStats.newUsersThisMonth}</Text>
                    <Text style={styles.userStatLabel}>Mới tháng này</Text>
                </View>
                <View style={[styles.userStatItem, { backgroundColor: '#F3E5F5' }]}>
                    <Text style={styles.userStatValue}>{userStats.activeUsers}</Text>
                    <Text style={styles.userStatLabel}>Đang hoạt động</Text>
                </View>
                {/* <View style={[styles.userStatItem, { backgroundColor: '#FCE4EC' }]}>
                    <Text style={styles.userStatValue}>{userStats.totalLogins.toLocaleString()}</Text>
                    <Text style={styles.userStatLabel}>Tổng lượt đăng nhập</Text>
                </View> */}
            </View>
        </View>
    );

    const UserGrowthChart: React.FC = () => (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Xu hướng đăng ký người dùng ({userGrowthTrend.totalGrowth} user trong 6 tháng)</Text>
            <View style={styles.growthChartContainer}>
                <View style={styles.growthBarsContainer}>
                    {userGrowthTrend.data.map((count, index) => {
                        const maxCount = Math.max(...userGrowthTrend.data);
                        const height = maxCount > 0 ? (count / maxCount) * 100 : 0;

                        return (
                            <View key={index} style={styles.growthBarColumn}>
                                <Text style={styles.growthBarValue}>{count}</Text>
                                <View style={styles.growthBarWrapper}>
                                    <View
                                        style={[
                                            styles.growthBar,
                                            {
                                                height: `${height}%`,
                                                backgroundColor: '#4CAF50'
                                            }
                                        ]}
                                    />
                                </View>
                                <Text style={styles.growthBarLabel}>{userGrowthTrend.labels[index]}</Text>
                            </View>
                        );
                    })}
                </View>
            </View>
        </View>
    );

    const UserRoleChart: React.FC = () => (
        <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>Phân bố vai trò người dùng ({userRoleDistribution.totalUsers} users)</Text>
            <View style={styles.roleDistributionContainer}>
                {userRoleDistribution.data.map((item, index) => (
                    <View key={item.role} style={styles.roleItem}>
                        <View style={styles.roleHeader}>
                            <View style={[styles.roleIndicator, { backgroundColor: index === 0 ? '#FF6B6B' : '#4ECDC4' }]} />
                            <Text style={styles.roleTitle}>{item.role.toUpperCase()}</Text>
                            <Text style={styles.rolePercentage}>{item.percentage}%</Text>
                        </View>
                        <View style={styles.roleStats}>
                            <Text style={styles.roleStatText}>Số lượng: {item.count}</Text>
                            <Text style={styles.roleStatText}>Tổng đăng nhập: {item.totalLogins.toLocaleString()}</Text>
                        </View>
                        <View style={styles.roleBarContainer}>
                            <View
                                style={[
                                    styles.roleBar,
                                    {
                                        width: `${item.percentage}%`,
                                        backgroundColor: index === 0 ? '#FF6B6B' : '#4ECDC4'
                                    }
                                ]}
                            />
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );

    // 10. Render
    if (loading) {
        return (
            <View style={[styles.container, styles.centerContent]}>
                <Text style={styles.loadingText}>Đang tải dữ liệu dashboard...</Text>
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerTitle}>Dashboard Admin</Text>
                    <Text style={styles.headerSubtitle}>Tổng quan hệ thống</Text>
                </View>
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Icon name="sign-out" size={24} color="#FF6B6B" />
                </TouchableOpacity>
            </View>

            {/* Quick Stats */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Thống kê nhanh</Text>
                <View style={styles.statsContainer}>
                    <StatCard
                        title="Tổng số quán"
                        value={quickStats.totalRestaurants.toLocaleString()}
                        color="#FF6B6B"
                    />
                    <StatCard
                        title="Thêm hôm nay"
                        value={quickStats.todayAdded}
                        subtitle="quán mới"
                        color="#4ECDC4"
                    />
                    <StatCard
                        title="Thêm tháng này"
                        value={quickStats.monthAdded}
                        subtitle="quán mới"
                        color="#45B7D1"
                    />
                    <StatCard
                        title="Đánh giá gần đây"
                        value={quickStats.recentReviews}
                        subtitle="đánh giá"
                        color="#FFA726"
                    />
                </View>
            </View>

            {/* Top Rated Restaurants */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Quán được đánh giá cao nhất</Text>
                {topRestaurants.length > 0 ? (
                    topRestaurants.map((restaurant, index) => (
                        <TouchableOpacity key={restaurant.id} style={styles.topRestaurantCard}>
                            <View style={styles.rankBadge}>
                                <Text style={styles.rankText}>{index + 1}</Text>
                            </View>
                            {/* <Image
                                source={{ uri: restaurant.image }}
                                style={styles.restaurantImage}
                            /> */}
                            <View style={styles.restaurantInfo}>
                                <Text style={styles.restaurantName}>{restaurant.name}</Text>
                                <View style={styles.ratingContainer}>
                                    {renderStars(restaurant.rating)}
                                    <Text style={styles.ratingText}>{restaurant.rating}</Text>
                                    <Text style={styles.reviewCount}>({restaurant.reviewCount} đánh giá)</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                ) : (
                    <Text style={styles.noDataText}>Không có dữ liệu quán hàng</Text>
                )}
            </View>

            {/* Recent Reviews */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Đánh giá gần đây</Text>
                {recentReviews.length > 0 ? (
                    recentReviews.map((review) => (
                        <View key={review.id} style={styles.reviewCard}>
                            <View style={styles.reviewHeader}>
                                <Image
                                    source={{ uri: review.userAvatar }}
                                    style={styles.userAvatar}
                                    onError={() => {
                                    }}
                                />
                                <View style={styles.reviewHeaderInfo}>
                                    <Text style={styles.restaurantNameReview}>{review.restaurantName}</Text>
                                    <View style={styles.reviewRating}>
                                        {renderStars(review.rating)}
                                        <Text style={styles.reviewDate}>{review.date}</Text>
                                    </View>
                                </View>
                                {review.hasImage && review.reviewImage && (
                                    <View style={styles.imageIndicator}>
                                        <Image
                                            source={{ uri: review.reviewImage }}
                                            style={styles.reviewImage}
                                        />
                                    </View>
                                )}
                            </View>
                            <Text style={styles.reviewComment}>{review.comment}</Text>
                        </View>
                    ))
                ) : (
                    <Text style={styles.noDataText}>Chưa có đánh giá nào gần đây.</Text>
                )}
            </View>

            {/* Rating Distribution Chart */}
            <View style={styles.section}>
                <RatingDistributionChart />
            </View>

            {/* Growth Trend Chart */}
            <View style={styles.section}>
                <GrowthTrendChart />
            </View>

            {/* User Statistics */}
            <View style={styles.section}>
                <UserStatsChart />
            </View>

            {/* User Growth Trend */}
            <View style={styles.section}>
                <UserGrowthChart />
            </View>

            {/* User Role Distribution */}
            <View style={styles.section}>
                <UserRoleChart />
            </View>

            {/* Bottom spacing */}
            <View style={{ height: 30 }} />

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    headerLeft: {
        flex: 1,
    },
    header: {
        display: 'flex',
        flexDirection: 'row',
        backgroundColor: '#fbfcee',
        padding: 20,
        paddingTop: 50,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 5,
    },
    headerSubtitle: {
        fontSize: 16,
        color: '#6c757d',
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    section: {
        marginTop: 20,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 15,
    },
    statsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    statCard: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        width: (screenWidth - 50) / 2,
        marginBottom: 10,
        borderLeftWidth: 4,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    statTitle: {
        fontSize: 14,
        color: '#6c757d',
        marginBottom: 5,
    },
    statValue: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    statSubtitle: {
        fontSize: 12,
        color: '#6c757d',
    },
    topRestaurantCard: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    rankBadge: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#FF6B6B',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    rankText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    restaurantImage: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 15,
    },
    restaurantInfo: {
        flex: 1,
    },
    restaurantName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 5,
    },
    ratingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    star: {
        color: '#FFD700',
        fontSize: 16,
        marginRight: 2,
    },
    ratingText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#3971b8',
        marginLeft: 5,
        marginRight: 5,
    },
    reviewCount: {
        fontSize: 12,
        color: '#6c757d',
    },
    reviewCard: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    reviewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    userAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    reviewHeaderInfo: {
        flex: 1,
    },
    restaurantNameReview: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 2,
    },
    reviewRating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    reviewDate: {
        fontSize: 12,
        color: '#6c757d',
        marginLeft: 10,
    },
    imageIndicator: {
        backgroundColor: '#e9ecef',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        overflow: 'hidden',
    },
    reviewImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
        backgroundColor: '#fff',
    },
    reviewComment: {
        fontSize: 14,
        color: '#495057',
        lineHeight: 20,
    },
    chartContainer: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 60,
        textAlign: 'center',
    },
    // New Simple Line Chart Styles
    simpleLineChartContainer: {
        paddingHorizontal: 10,
    },
    chartValuesRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    chartValueItem: {
        alignItems: 'center',
        flex: 1,
    },
    chartValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    chartDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginBottom: 5,
    },
    chartLabel: {
        fontSize: 12,
        color: '#6c757d',
    },
    lineVisualization: {
        marginBottom: 20,
    },
    lineContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        height: 60,
        paddingHorizontal: 10,
    },
    linePoint: {
        flex: 1,
        alignItems: 'center',
    },
    lineBar: {
        width: 4,
        borderRadius: 2,
    },
    chartSummary: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#e9ecef',
    },
    summaryItem: {
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#6c757d',
        marginBottom: 3,
    },
    summaryValue: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    // Existing Bar Chart Styles
    simpleChartContainer: {
        paddingHorizontal: 20,
    },
    chartArea: {
        position: 'relative',
        marginBottom: 30,
    },
    barContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    bar: {
        borderRadius: 4,
        marginBottom: 5,
    },
    barValueLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    barLabel: {
        fontSize: 12,
        color: '#6c757d',
        marginTop: 5,
    },
    //add 
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    loadingText: {
        fontSize: 16,
        color: '#666',
        fontStyle: 'italic',
        marginTop: 10,
    },

    noDataText: {
        fontSize: 16,
        color: '#999',
        textAlign: 'center',
        marginTop: 20,
    },

    // Thêm vào StyleSheet của DashboardAdmin component

    // Chart Containers
    // chartContainer: {
    //     backgroundColor: '#FFFFFF',
    //     borderRadius: 12,
    //     padding: 16,
    //     marginBottom: 16,
    //     elevation: 2,
    //     shadowColor: '#000',
    //     shadowOffset: { width: 0, height: 1 },
    //     shadowOpacity: 0.1,
    //     shadowRadius: 4,
    // },
    // chartTitle: {
    //     fontSize: 16,
    //     fontWeight: '600',
    //     color: '#2C3E50',
    //     marginBottom: 16,
    //     textAlign: 'center',
    // },

    // Rating Distribution Styles
    ratingBarsContainer: {
        paddingHorizontal: 8,
    },
    ratingBarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        height: 24,
    },
    ratingLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        width: 60,
        marginRight: 12,
    },
    ratingStars: {
        fontSize: 12,
        color: '#FFD700',
        marginRight: 4,
    },
    ratingNumber: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
    },
    ratingBarContainer: {
        flex: 1,
        height: 16,
        backgroundColor: '#F5F5F5',
        borderRadius: 8,
        marginRight: 12,
        overflow: 'hidden',
    },
    ratingBar: {
        height: '100%',
        borderRadius: 8,
        minWidth: 2,
    },
    ratingCount: {
        fontSize: 12,
        color: '#666',
        fontWeight: '500',
        width: 80,
        textAlign: 'right',
    },

    // Growth Trend Styles
    growthChartContainer: {
        paddingHorizontal: 8,
    },
    growthBarsContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        height: 120,
        paddingTop: 20,
    },
    growthBarColumn: {
        flex: 1,
        alignItems: 'center',
        marginHorizontal: 2,
    },
    growthBarValue: {
        fontSize: 10,
        color: '#666',
        fontWeight: '600',
        marginBottom: 4,
        textAlign: 'center',
    },
    growthBarWrapper: {
        width: 24,
        height: 80,
        backgroundColor: '#F5F5F5',
        borderRadius: 4,
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    growthBar: {
        width: '100%',
        borderRadius: 4,
        minHeight: 2,
    },
    growthBarLabel: {
        fontSize: 10,
        color: '#666',
        fontWeight: '500',
        marginTop: 8,
        textAlign: 'center',
    },

    userStatsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    userStatItem: {
        width: '48%',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        alignItems: 'center',
    },
    userStatValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 5,
    },
    userStatLabel: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
    },
    roleDistributionContainer: {
        paddingTop: 10,
    },
    roleItem: {
        marginBottom: 20,
        backgroundColor: '#F8F9FA',
        padding: 15,
        borderRadius: 12,
    },
    roleHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    roleIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 10,
    },
    roleTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
        color: '#333',
    },
    rolePercentage: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#007AFF',
    },
    roleStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    roleStatText: {
        fontSize: 13,
        color: '#666',
    },
    roleBarContainer: {
        height: 8,
        backgroundColor: '#E0E0E0',
        borderRadius: 4,
        overflow: 'hidden',
    },
    roleBar: {
        height: '100%',
        borderRadius: 4,
    },
});

export default DashboardAdmin;