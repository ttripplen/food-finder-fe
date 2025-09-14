import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl, Image, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { StyleSheet } from 'react-native';
import { API_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

interface Restaurant {
    _id: string;
    name: string;
    address: string;
    image?: string;
}

interface Booking {
    _id: string;
    restaurant: Restaurant;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    bookingDate: string;
    timeSlot: string;
    numberOfGuests: number;
    specialRequests: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    createdAt: string;
    confirmedAt?: string;
}

interface GroupedBookings {
    pending: Booking[];
    confirmed: Booking[];
    completed: Booking[];
    cancelled: Booking[];
}

type RootStackParamList = {
    BookingHistory: undefined;
};

type BookingHistoryNavigationProp = StackNavigationProp<RootStackParamList, 'BookingHistory'>;

const BookingHistory: React.FC = () => {
    const navigation = useNavigation<BookingHistoryNavigationProp>();
    const [bookings, setBookings] = useState<GroupedBookings>({
        pending: [],
        confirmed: [],
        completed: [],
        cancelled: []
    });
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<'pending' | 'confirmed' | 'history'>('pending');
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        const loadUserId = async () => {
            try {
                const storedId = await AsyncStorage.getItem('userId');
                setUserId(storedId);
                if (storedId) {
                    fetchBookings(storedId);
                }
            } catch (error) {
                console.error('❌ Lỗi khi đọc userId từ AsyncStorage:', error);
            }
        };

        loadUserId();
    }, []);

    const fetchBookings = async (customerId: string) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_URL}/api/bookings/customer/${customerId}`);

            if (response.ok) {
                const data = await response.json();
                setBookings(data.bookings);
            } else {
                Alert.alert('Lỗi', 'Không thể tải lịch sử đặt bàn');
            }
        } catch (error) {
            console.error('Error fetching bookings:', error);
            Alert.alert('Lỗi', 'Không thể kết nối đến server');
        } finally {
            setLoading(false);
        }
    };

    const onRefresh = async () => {
        if (userId) {
            setRefreshing(true);
            await fetchBookings(userId);
            setRefreshing(false);
        }
    };

    const handleCancelBooking = async (bookingId: string) => {
        Alert.alert(
            'Xác nhận hủy',
            'Bạn có chắc chắn muốn hủy đặt bàn này?',
            [
                { text: 'Không', style: 'cancel' },
                {
                    text: 'Hủy đặt bàn',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            // Option 1: If your route is set up as DELETE /api/bookings/:bookingId
                            const response = await fetch(`${API_URL}/api/bookings/${bookingId}`, {
                                method: 'DELETE',
                                headers: {
                                    'Content-Type': 'application/json',
                                    // Add authorization header if you have authentication
                                    // 'Authorization': `Bearer ${token}`,
                                },
                                body: JSON.stringify({ customerId: userId })
                            });

                            if (!response.ok) {
                                // Log the response for debugging
                                const textResponse = await response.text();
                                console.error('Server response:', textResponse);
                                throw new Error(`HTTP error! status: ${response.status}`);
                            }

                            // Check if the response is JSON
                            const contentType = response.headers.get('content-type');
                            if (contentType && contentType.includes('application/json')) {
                                const result = await response.json();
                                Alert.alert('Thành công', result.message || 'Hủy đặt bàn thành công');
                                if (userId) {
                                    fetchBookings(userId);
                                }
                            } else {
                                // If not JSON, it might be HTML (error page)
                                const textResponse = await response.text();
                                console.error('Non-JSON response:', textResponse);
                                Alert.alert('Lỗi', 'Server trả về định dạng không hợp lệ');
                            }

                        } catch (error: any) {
                            console.error('Error cancelling booking:', error);

                            // More specific error handling
                            if (error instanceof TypeError && error.message.includes('Network request failed')) {
                                Alert.alert('Lỗi', 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
                            } else if (error instanceof SyntaxError && error.message.includes('JSON Parse error')) {
                                Alert.alert('Lỗi', 'Server trả về dữ liệu không hợp lệ. Vui lòng thử lại sau.');
                            } else {
                                Alert.alert('Lỗi', error.message || 'Không thể hủy đặt bàn');
                            }
                        }
                    }
                }
            ]
        );
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const formatDateTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':
                return '#f7c844';
            case 'confirmed':
                return '#34C759';
            case 'completed':
                return '#4caf50';
            case 'cancelled':
                return '#ff6b6b';
            default:
                return '#8E8E93';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'pending':
                return 'Chờ xác nhận';
            case 'confirmed':
                return 'Đã xác nhận';
            case 'completed':
                return 'Hoàn thành';
            case 'cancelled':
                return 'Đã hủy';
            default:
                return status;
        }
    };

    const renderBookingCard = (booking: Booking) => (
        <View key={booking._id} style={styles.bookingCard}>
            <View style={styles.bookingHeader}>
                <View style={styles.restaurantInfo}>
                    {booking.restaurant.image && (
                        <Image source={{ uri: booking.restaurant.image }} style={styles.restaurantImage} />
                    )}
                    <View style={styles.restaurantDetails}>
                        <Text style={styles.restaurantName}>{booking.restaurant.name}</Text>
                        <Text style={styles.restaurantAddress}>{booking.restaurant.address}</Text>
                    </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status) }]}>
                    <Text style={styles.statusText}>{getStatusText(booking.status)}</Text>
                </View>
            </View>

            <View style={styles.bookingDetails}>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Ngày:</Text>
                    <Text style={styles.detailValue}>{formatDate(booking.bookingDate)}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Giờ:</Text>
                    <Text style={styles.detailValue}>{booking.timeSlot}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Số khách:</Text>
                    <Text style={styles.detailValue}>{booking.numberOfGuests} người</Text>
                </View>
                {booking.specialRequests && (


                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Yêu cầu:</Text>
                        <Text style={styles.detailValue}>{booking.specialRequests}</Text>
                    </View>
                )}
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Đặt lúc:</Text>
                    <Text style={styles.detailValue}>{formatDateTime(booking.createdAt)}</Text>
                </View>
                {booking.confirmedAt && (
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Xác nhận lúc:</Text>
                        <Text style={styles.detailValue}>{formatDateTime(booking.confirmedAt)}</Text>
                    </View>
                )}
            </View>

            {booking.status === 'pending' && (
                <View style={styles.actionButtons}>
                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={() => handleCancelBooking(booking._id)}
                    >
                        <Text style={styles.cancelButtonText}>Hủy đặt bàn</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    const renderTabContent = () => {
        let bookingsToShow: Booking[] = [];

        switch (activeTab) {
            case 'pending':
                bookingsToShow = bookings.pending;
                break;
            case 'confirmed':
                bookingsToShow = bookings.confirmed;
                break;
            case 'history':
                bookingsToShow = [...bookings.completed, ...bookings.cancelled];
                break;
        }

        if (bookingsToShow.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>
                        {activeTab === 'pending' && 'Không có đặt bàn nào đang chờ xác nhận'}
                        {activeTab === 'confirmed' && 'Không có đặt bàn nào đã được xác nhận'}
                        {activeTab === 'history' && 'Không có lịch sử đặt bàn'}
                    </Text>
                </View>
            );
        }

        return bookingsToShow.map(renderBookingCard);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Đang tải lịch sử đặt bàn...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.locationSearch}>
                <View>
                    <Text style={styles.locationTitle}>Lịch sử đặt bàn</Text>
                </View>
                <View style={styles.searchRow}>
                    <View style={styles.searchBox}>
                        <Ionicons name="search" size={20} color="#3971b8" />
                        <TextInput
                            placeholder="Tìm kiếm"
                            style={styles.input}
                        // value={searchQuery}
                        // onChangeText={(text) => setSearchQuery(text)}
                        />
                    </View>
                    <TouchableOpacity style={styles.customIconButton}>
                        <Ionicons name="options-outline" size={22} color="#3971b8" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Tab Navigation */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'pending' && styles.activeTab]}
                    onPress={() => setActiveTab('pending')}
                >
                    <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
                        Chờ xác nhận
                    </Text>
                    <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
                        ({bookings.pending.length})
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'confirmed' && styles.activeTab]}
                    onPress={() => setActiveTab('confirmed')}
                >
                    <Text style={[styles.tabText, activeTab === 'confirmed' && styles.activeTabText]}>
                        Đã xác nhận
                    </Text>
                    <Text style={[styles.tabText, activeTab === 'confirmed' && styles.activeTabText]}>
                        ({bookings.confirmed.length})
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'history' && styles.activeTab]}
                    onPress={() => setActiveTab('history')}
                >
                    <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
                        Lịch sử
                    </Text>
                    <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
                        ({bookings.completed.length + bookings.cancelled.length})
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView
                style={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {renderTabContent()}
                <View style={styles.bottomSpacing} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee'
    },
    locationSearch: {
        flex: 1,
        width: "100%",
        height: 180,
        backgroundColor: "#3971b8",
        borderRadius: 0,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        padding: 20,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 10,
        position: "absolute",
        top: 0,
        justifyContent: "center",
        borderLeftWidth: 5,
        borderRightWidth: 5,
        borderBottomWidth: 5,
        borderColor: "#c8d69b",
    },
    locationTitle: {
        color: '#3971b8',
        fontWeight: '500',
        fontSize: 20,
        padding: 10,
        backgroundColor: '#f8eba8',
        textAlign: 'center',
        borderRadius: 8,
    },
    searchBox: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        alignItems: 'center',
        height: 50,
        width: "84%"
    },
    input: {
        flex: 1,
        color: '#3971b8',
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
    },
    customIconButton: {
        marginLeft: 12,
        backgroundColor: '#f8eba8',
        padding: 10,
        borderRadius: 12,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F5F5'
    },
    loadingText: {
        fontSize: 16,
        color: '#8E8E93'
    },
    header: {
        backgroundColor: '#FFFFFF',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA'
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#000000',
        textAlign: 'center'
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#f8eba8',
        marginTop: 200, // Để tránh overlap với locationSearch
        marginHorizontal: 20,
        borderRadius: 12,
        padding: 4,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
        borderWidth: 2,
        borderColor: '#c8d69b',
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 2,
        backgroundColor: 'transparent',
    },
    activeTab: {
        backgroundColor: '#3971b8',
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#3971b8',
        textAlign: 'center',
        lineHeight: 18,
    },
    activeTabText: {
        color: '#f8eba8',
        fontWeight: '600',
    },
    content: {
        flex: 1,
        padding: 15
    },
    bookingCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1
        },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2
    },
    bookingHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 15
    },
    restaurantInfo: {
        flexDirection: 'row',
        flex: 1,
        marginRight: 10
    },
    restaurantImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
        marginRight: 12
    },
    restaurantDetails: {
        flex: 1
    },
    restaurantName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#000000',
        marginBottom: 4
    },
    restaurantAddress: {
        fontSize: 14,
        color: '#8E8E93'
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#FFFFFF'
    },
    bookingDetails: {
        marginBottom: 15
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8
    },
    detailLabel: {
        fontSize: 14,
        color: '#8E8E93',
        fontWeight: '500'
    },
    detailValue: {
        fontSize: 14,
        color: '#000000'
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end'
    },
    cancelButton: {
        backgroundColor: '#ff6b6b',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8
    },
    cancelButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600'
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 50
    },
    emptyStateText: {
        fontSize: 16,
        color: '#8E8E93',
        textAlign: 'center'
    },
    bottomSpacing: {
        height: 20
    }
});

export default BookingHistory;