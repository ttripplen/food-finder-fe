import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    RefreshControl,
    Dimensions,
    ActivityIndicator,
    Alert,
    TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/FontAwesome';

const { width } = Dimensions.get('window');

interface BookingStats {
    pending: number;
    confirmed: number;
    completed: number;
    cancelled: number;
}

interface TodayBooking {
    _id: string;
    customerName: string;
    customerPhone: string;
    timeSlot: string;
    numberOfGuests: number;
    status: string;
}

interface RecentBooking {
    _id: string;
    customerName: string;
    customerPhone: string;
    bookingDate: string;
    timeSlot: string;
    numberOfGuests: number;
    status: string;
    createdAt: string;
}

interface DashboardData {
    stats: BookingStats;
    total: number;
    todayBookings: TodayBooking[];
    recentBookings: RecentBooking[];
}

const BookingDashboard: React.FC = ({ navigation }: any) => {
    const [restaurantId, setRestaurantId] = useState<string | null>(null);
    const [restaurantIdLoading, setRestaurantIdLoading] = useState(true); // 🔧 Thêm state riêng cho việc load restaurantId
    const [dashboardData, setDashboardData] = useState<DashboardData>({
        stats: { pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
        total: 0,
        todayBookings: [],
        recentBookings: [],
    });
    const [loading, setLoading] = useState(false); // 🔧 Chỉ dùng cho việc load dashboard data
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null); // 🔧 Thêm error state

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

    useEffect(() => {
        const fetchRestaurantId = async () => {
            try {
                let restaurantId = await AsyncStorage.getItem('restaurantId');

                if (!restaurantId) {

                    const userId = await AsyncStorage.getItem('userId');
                    const token = await AsyncStorage.getItem('token');

                    if (userId && token) {
                        try {
                            const response = await fetch(`${API_URL}/api/users/${userId}`, {
                                method: 'GET',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                },
                            });


                            if (response.ok) {
                                const userData = await response.json();

                                if (userData.restaurantId) {
                                    const restaurantIdValue = typeof userData.restaurantId === 'object'
                                        ? userData.restaurantId.$oid || userData.restaurantId._id || userData.restaurantId
                                        : userData.restaurantId;

                                    if (restaurantIdValue) {
                                        restaurantId = restaurantIdValue;
                                        await AsyncStorage.setItem('restaurantId', restaurantIdValue);
                                    }
                                } else {
                                    console.warn('⚠️ [BookingDashboard] No restaurantId in user data');
                                }
                            } else {
                                const errorData = await response.json();
                                console.error('❌ [BookingDashboard] Failed to fetch user data:', response.status, errorData);
                            }
                        } catch (apiError) {
                            console.error('❌ [BookingDashboard] Error fetching user data:', apiError);
                        }
                    } else {
                        console.warn('⚠️ [BookingDashboard] Missing userId or token');
                    }
                }

                if (restaurantId) {
                    setRestaurantId(restaurantId);
                    setError(null);
                } else {
                    console.warn('⚠️ [BookingDashboard] No restaurantId found');
                    setError('Không tìm thấy thông tin nhà hàng. Vui lòng đăng nhập lại.');
                }
            } catch (err) {
                console.error('❌ [BookingDashboard] Error fetching restaurantId:', err);
                setError('Lỗi khi lấy thông tin nhà hàng');
            } finally {
                setRestaurantIdLoading(false);
            }
        };

        fetchRestaurantId();
    }, []);

    // 🔧 Gọi API lấy dashboard data
    const fetchDashboardData = useCallback(async () => {
        if (!restaurantId) {
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const response = await fetch(`${API_URL}/api/bookings/stats/${restaurantId}`);

            if (response.ok) {
                const data = await response.json();

                setDashboardData({
                    stats: data.stats || { pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
                    total: data.total || 0,
                    todayBookings: data.todayBookings || [],
                    recentBookings: data.recentBookings || [],
                });
                setError(null);
            } else {
                const errorData = await response.json();
                console.error('❌ [BookingDashboard] API error:', errorData);
                throw new Error(errorData.message || 'Không thể lấy dữ liệu thống kê');
            }
        } catch (error: any) {
            console.error('❌ [BookingDashboard] Error fetching dashboard:', error);
            setError(error.message || 'Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [restaurantId]);

    // 🔧 Refresh control
    const onRefresh = () => {
        setRefreshing(true);
        fetchDashboardData();
    };

    // 🔧 Focus effect (khi quay lại màn hình)
    useFocusEffect(
        useCallback(() => {
            if (restaurantId && !restaurantIdLoading) {
                fetchDashboardData();
            }
        }, [fetchDashboardData, restaurantId, restaurantIdLoading])
    );

    // 🔧 Hiển thị loading chỉ khi đang load restaurantId
    if (restaurantIdLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#4caf50" />
                <Text style={styles.loadingText}>Đang khởi tạo...</Text>
            </View>
        );
    }

    // 🔧 Hiển thị error nếu không có restaurantId
    if (error) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
                <Text style={styles.errorSubText}>
                    Vui lòng kiểm tra lại thông tin đăng nhập
                </Text>
            </View>
        );
    }

    // 🔧 Hiển thị thông báo nếu không có restaurantId
    if (!restaurantId) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Không tìm thấy thông tin nhà hàng</Text>
                <Text style={styles.errorSubText}>
                    Vui lòng đăng nhập lại để tiếp tục
                </Text>
            </View>
        );
    }

    const { stats, total, todayBookings, recentBookings } = dashboardData;

    // Helpers
    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Chào buổi sáng';
        if (hour < 18) return 'Chào buổi chiều';
        return 'Chào buổi tối';
    };

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('vi-VN');
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return '#f7c844';
            case 'confirmed': return '#4caf50';
            case 'completed': return '#3971b8';
            case 'cancelled': return '#ff6b6b';
            default: return '#757575';
        }
    };
    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'pending': return 'Chờ xác nhận';
            case 'confirmed': return 'Đã xác nhận';
            case 'completed': return 'Hoàn thành';
            case 'cancelled': return 'Đã hủy';
            default: return status;
        }
    };

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    colors={['#4caf50']}
                />
            }
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerTitle}>{getGreeting()}!</Text>
                    <Text style={styles.date}>
                        {new Date().toLocaleDateString('vi-VN', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                        })}
                    </Text>
                </View>
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Icon name="sign-out" size={24} color="#FF6B6B" />
                </TouchableOpacity>
            </View>

            {/* 🔧 Loading indicator cho dashboard data */}
            {loading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="small" color="#4caf50" />
                    <Text style={styles.loadingOverlayText}>Đang cập nhật...</Text>
                </View>
            )}

            {/* Stats */}
            <View style={styles.statsContainer}>
                <Text style={styles.sectionTitle}>Tổng quan</Text>
                <View style={styles.statsRow}>
                    {(['pending', 'confirmed', 'completed', 'cancelled'] as const).map(key => (
                        <View key={key} style={[styles.statsCard, { borderLeftColor: getStatusColor(key) }]}>
                            <Text style={styles.statsValue}>{stats[key]}</Text>
                            <Text style={styles.statsTitle}>{getStatusLabel(key)}</Text>
                        </View>
                    ))}
                </View>
                <View style={styles.totalCard}>
                    <Text style={styles.totalValue}>{total}</Text>
                    <Text style={styles.totalLabel}>Tổng đặt bàn</Text>
                </View>
            </View>

            {/* Today's Bookings */}
            {/* <View style={styles.section}>
                <Text style={styles.sectionTitle}>Đặt bàn hôm nay ({todayBookings.length})</Text>
                {todayBookings.length === 0 ? (
                    <Text style={styles.emptyText}>Không có đặt bàn nào hôm nay</Text>
                ) : (
                    todayBookings.map(item => (
                        <View key={item._id} style={styles.bookingItem}>
                            <View style={styles.timeSlot}>
                                <Text style={styles.timeSlotText}>{item.timeSlot}</Text>
                            </View>
                            <View style={styles.bookingDetails}>
                                <Text style={styles.customerName}>{item.customerName}</Text>
                                <Text style={styles.customerPhone}>{item.customerPhone}</Text>
                                <Text style={styles.guestCount}>{item.numberOfGuests} người</Text>
                            </View>
                            <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                        </View>
                    ))
                )}
            </View> */}

            {/* Recent Bookings */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Hoạt động gần đây</Text>
                {recentBookings.length === 0 ? (
                    <Text style={styles.emptyText}>Chưa có hoạt động gần đây</Text>
                ) : (
                    recentBookings.map(item => (
                        <View key={item._id} style={styles.bookingItem}>
                            <View style={styles.bookingDetails}>
                                <Text style={styles.customerName}>{item.customerName}</Text>
                                <Text style={styles.customerPhone}>{item.customerPhone}</Text>
                                <Text style={styles.bookingDate}>
                                    {formatDate(item.bookingDate)} - {item.timeSlot}
                                </Text>
                            </View>
                            <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                        </View>
                    ))
                )}
            </View>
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
    greeting: {
        fontSize: 24,
        fontWeight: '700',
        color: '#343b1b',
        marginBottom: 5,
    },
    date: {
        fontSize: 16,
        color: '#666',
        textTransform: 'capitalize',
    },
    statsContainer: {
        backgroundColor: '#fff',
        margin: 15,
        borderRadius: 12,
        padding: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#343b1b',
        marginBottom: 15,
    },
    statsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statsCard: {
        width: (width - 80) / 2,
        backgroundColor: '#f8f9fa',
        borderRadius: 8,
        padding: 15,
        marginBottom: 10,
        borderLeftWidth: 4,
    },
    statsValue: {
        fontSize: 28,
        fontWeight: '700',
        color: '#343b1b',
        marginBottom: 5,
    },
    statsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
        marginBottom: 5,
    },
    totalCard: {
        backgroundColor: '#3971b8',
        borderRadius: 8,
        padding: 20,
        alignItems: 'center',
    },
    totalValue: {
        fontSize: 36,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 5,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
        opacity: 0.9,
    },
    section: {
        backgroundColor: '#fff',
        margin: 15,
        marginTop: 0,
        borderRadius: 12,
        padding: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    bookingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    timeSlot: {
        width: 70,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgb(249, 242, 207)',
        borderRadius: 8,
        paddingVertical: 10,
        marginRight: 15,
    },
    timeSlotText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#343b1b',
    },
    bookingDetails: {
        flex: 1,
    },
    customerName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#3971b8',
        marginBottom: 4,
    },
    customerPhone: {
        fontSize: 14,
        color: '#666',
        marginBottom: 2,
    },
    guestCount: {
        fontSize: 14,
        color: '#888',
    },
    bookingDate: {
        fontSize: 14,
        color: '#666',
    },
    statusDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: 10,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 12,
        color: '#555',
        fontSize: 16,
    },
    // 🔧 Thêm styles cho error container
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        padding: 20,
    },
    errorText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#ff6b6b',
        textAlign: 'center',
        marginBottom: 10,
    },
    errorSubText: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
    },
    // 🔧 Thêm styles cho loading overlay
    loadingOverlay: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        paddingVertical: 10,
        marginHorizontal: 15,
        borderRadius: 8,
        marginBottom: 10,
    },
    loadingOverlayText: {
        marginLeft: 10,
        color: '#666',
        fontSize: 14,
    },
});

export default BookingDashboard;