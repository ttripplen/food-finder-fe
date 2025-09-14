import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    Alert,
    RefreshControl,
    Modal,
    ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { API_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface BookingItem {
    _id: string;
    customer: {
        username: string;
        phone: string;
        email: string;
    };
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

interface BookingManagementProps {
    restaurantId: string;
    staffId: string;
}

const BookingManagement: React.FC<Partial<BookingManagementProps>> = () => {
    const [restaurantId, setRestaurantId] = useState<string | null>(null);
    const [staffId, setStaffId] = useState<string | null>(null);

    const [bookings, setBookings] = useState<BookingItem[]>([]);
    const [filteredBookings, setFilteredBookings] = useState<BookingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState<string>('pending');
    const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    const statusFilters = [
        { key: 'pending', label: 'Chờ xác nhận', color: '#f7c844' },
        { key: 'confirmed', label: 'Đã xác nhận', color: '#4caf50' },
        { key: 'completed', label: 'Hoàn thành', color: '#3971b8' },
        { key: 'cancelled', label: 'Đã hủy', color: '#ff6b6b' },
        { key: 'all', label: 'Tất cả', color: '#757575' },
    ];

    // ✅ FIX: Sử dụng useFocusEffect để load lại data mỗi khi component được focus
    useFocusEffect(
        useCallback(() => {
            const fetchIds = async () => {
                try {
                    const storedRestaurantId = await AsyncStorage.getItem('restaurantId');
                    const storedStaffId = await AsyncStorage.getItem('staffId');
                    const storedUserId = await AsyncStorage.getItem('userId');

                    const finalStaffId = storedStaffId || storedUserId;

                    setRestaurantId(storedRestaurantId);
                    setStaffId(finalStaffId);

                } catch (error) {
                    console.error('❌ Lỗi khi lấy dữ liệu từ AsyncStorage:', error);
                }
            };
            fetchIds();
        }, [])
    );

    // ✅ FIX: Fetch bookings khi có đủ restaurantId và staffId
    useEffect(() => {
        if (restaurantId && staffId) {
            fetchBookings();
        } else {
        }
    }, [restaurantId, staffId, selectedStatus]);

    // Thêm debug cho fetchBookings
    const fetchBookings = useCallback(async () => {

        if (!restaurantId) {
            return;
        }

        try {
            const apiUrl = `${API_URL}/api/bookings/restaurant/${restaurantId}?status=${selectedStatus}`;

            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });


            if (response.ok) {
                const data = await response.json();
                setBookings(data.bookings || []);
                filterBookings(data.bookings || [], selectedStatus);
            } else {
                const errorData = await response.json();
                throw new Error('Failed to fetch bookings');
            }
        } catch (error: any) {
            console.error('❌ Error fetching bookings:', error);
            Alert.alert('Lỗi', 'Không thể tải danh sách đặt bàn: ' + error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [restaurantId, selectedStatus]);

    const filterBookings = (allBookings: BookingItem[], status: string) => {
        if (status === 'all') {
            setFilteredBookings(allBookings);
        } else {
            setFilteredBookings(allBookings.filter(booking => booking.status === status));
        }
    };

    const handleStatusFilter = (status: string) => {
        setSelectedStatus(status);
        filterBookings(bookings, status);
    };

    const confirmBooking = async (bookingId: string) => {

        if (!staffId) {
            Alert.alert('Lỗi', 'Không tìm thấy thông tin nhân viên. Vui lòng đăng nhập lại.');
            return;
        }

        try {
            const apiUrl = `${API_URL}/api/bookings/confirm/${bookingId}`;

            const requestBody = { staffId };

            const response = await fetch(apiUrl, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            });


            const responseData = await response.json();

            if (response.ok) {
                Alert.alert('Thành công', 'Đã xác nhận đặt bàn');
                fetchBookings();
            } else {
                Alert.alert('Lỗi', responseData.message || 'Không thể xác nhận đặt bàn');
            }
        } catch (error: any) {
            console.error('❌ Error confirming booking:', error);
            Alert.alert('Lỗi', 'Lỗi kết nối: ' + error.message);
        }
    };

    const rejectBooking = async (bookingId: string) => {

        if (!staffId) {
            Alert.alert('Lỗi', 'Không tìm thấy thông tin nhân viên. Vui lòng đăng nhập lại.');
            return;
        }

        Alert.alert('Xác nhận từ chối', 'Bạn có chắc chắn muốn từ chối đặt bàn này?', [
            { text: 'Hủy', style: 'cancel' },
            {
                text: 'Từ chối',
                style: 'destructive',
                onPress: async () => {
                    try {
                        const apiUrl = `${API_URL}/api/bookings/reject/${bookingId}`;

                        const requestBody = { staffId };

                        const response = await fetch(apiUrl, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(requestBody),
                        });


                        const responseData = await response.json();

                        if (response.ok) {
                            Alert.alert('Thành công', 'Đã từ chối đặt bàn');
                            fetchBookings();
                        } else {
                            Alert.alert('Lỗi', responseData.message || 'Không thể từ chối đặt bàn');
                        }
                    } catch (error: any) {
                        console.error('❌ Error rejecting booking:', error);
                        Alert.alert('Lỗi', 'Lỗi kết nối: ' + error.message);
                    }
                },
            },
        ]);
    };

    const completeBooking = async (bookingId: string) => {
        try {
            const response = await fetch(`${API_URL}/api/bookings/complete/${bookingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
            });

            if (response.ok) {
                Alert.alert('Thành công', 'Đã đánh dấu hoàn thành');
                fetchBookings();
            } else {
                throw new Error('Failed to complete booking');
            }
        } catch (error) {
            console.error('Error completing booking:', error);
            Alert.alert('Lỗi', 'Không thể hoàn thành đặt bàn');
        }
    };

    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleDateString('vi-VN');

    const formatTime = (timeString: string) => timeString;

    const showBookingDetails = (booking: BookingItem) => {
        setSelectedBooking(booking);
        setDetailModalVisible(true);
    };

    const renderBookingItem = ({ item }: { item: BookingItem }) => {
        const statusColor = statusFilters.find(s => s.key === item.status)?.color || '#757575';

        return (
            <TouchableOpacity
                style={styles.bookingCard}
                onPress={() => showBookingDetails(item)}
            >
                <View style={styles.bookingHeader}>
                    <View style={styles.customerInfo}>
                        <Text style={styles.customerName}>{item.customerName}</Text>
                        <Text style={styles.customerPhone}>{item.customerPhone}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
                        <Text style={styles.statusText}>
                            {statusFilters.find(s => s.key === item.status)?.label}
                        </Text>
                    </View>
                </View>

                <View style={styles.bookingInfo}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Ngày:</Text>
                        <Text style={styles.infoValue}>{formatDate(item.bookingDate)}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Giờ:</Text>
                        <Text style={styles.infoValue}>{formatTime(item.timeSlot)}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Số người:</Text>
                        <Text style={styles.infoValue}>{item.numberOfGuests} người</Text>
                    </View>
                </View>

                {item.specialRequests && (
                    <View style={styles.specialRequests}>
                        <Text style={styles.specialRequestsLabel}>Yêu cầu đặc biệt:</Text>
                        <Text style={styles.specialRequestsText}>{item.specialRequests}</Text>
                    </View>
                )}

                {item.status === 'pending' && (
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.confirmButton]}
                            onPress={() => confirmBooking(item._id)}
                        >
                            <Text style={styles.buttonText}>Xác nhận</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.rejectButton]}
                            onPress={() => rejectBooking(item._id)}
                        >
                            <Text style={styles.buttonText}>Từ chối</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {item.status === 'confirmed' && (
                    <View style={styles.actionButtons}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.completeButton]}
                            onPress={() => completeBooking(item._id)}
                        >
                            <Text style={styles.buttonText}>Hoàn thành</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    // Refresh handler
    const onRefresh = () => {
        setRefreshing(true);
        fetchBookings();
    };

    // Focus effect
    useFocusEffect(
        useCallback(() => {
            fetchBookings();
        }, [fetchBookings])
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerTitle}>Quản lý đơn Booking</Text>
                    <Text style={styles.headerSubtitle}>Tổng quan tất cả booking của hệ thống</Text>
                </View>
            </View>
            {/* Status Filter */}
            <View style={styles.statusTabContainer}>
                {statusFilters.map((filter) => (
                    <TouchableOpacity
                        key={filter.key}
                        style={[
                            styles.statusTabItem,
                            { backgroundColor: filter.color },
                            selectedStatus === filter.key && styles.selectedStatusTab,
                        ]}
                        onPress={() => handleStatusFilter(filter.key)}
                    >
                        <Text style={styles.statusTabLabel}>{filter.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Bookings List */}
            <FlatList
                data={filteredBookings}
                renderItem={renderBookingItem}
                keyExtractor={(item) => item._id}
                style={styles.bookingsList}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>
                            {loading ? 'Đang tải...' : 'Không có đặt bàn nào'}
                        </Text>
                    </View>
                }
            />

            {/* Booking Details Modal */}
            <Modal
                visible={detailModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setDetailModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        {selectedBooking && (
                            <ScrollView>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Chi tiết đặt bàn</Text>
                                    <TouchableOpacity
                                        style={styles.closeButton}
                                        onPress={() => setDetailModalVisible(false)}
                                    >
                                        <Text style={styles.closeButtonText}>✕</Text>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.detailSection}>
                                    <Text style={styles.sectionTitle}>Thông tin khách hàng</Text>
                                    <Text style={styles.detailText}>Tên: {selectedBooking.customerName}</Text>
                                    <Text style={styles.detailText}>SĐT: {selectedBooking.customerPhone}</Text>
                                    <Text style={styles.detailText}>Email: {selectedBooking.customerEmail}</Text>
                                </View>

                                <View style={styles.detailSection}>
                                    <Text style={styles.sectionTitle}>Thông tin đặt bàn</Text>
                                    <Text style={styles.detailText}>
                                        Ngày: {formatDate(selectedBooking.bookingDate)}
                                    </Text>
                                    <Text style={styles.detailText}>
                                        Giờ: {formatTime(selectedBooking.timeSlot)}
                                    </Text>
                                    <Text style={styles.detailText}>
                                        Số người: {selectedBooking.numberOfGuests}
                                    </Text>
                                    <Text style={styles.detailText}>
                                        Trạng thái: {statusFilters.find(s => s.key === selectedBooking.status)?.label}
                                    </Text>
                                </View>

                                {selectedBooking.specialRequests && (
                                    <View style={styles.detailSection}>
                                        <Text style={styles.sectionTitle}>Yêu cầu đặc biệt</Text>
                                        <Text style={styles.detailText}>{selectedBooking.specialRequests}</Text>
                                    </View>
                                )}

                                <View style={styles.detailSection}>
                                    <Text style={styles.sectionTitle}>Thời gian tạo</Text>
                                    <Text style={styles.detailText}>
                                        {new Date(selectedBooking.createdAt).toLocaleString('vi-VN')}
                                    </Text>
                                </View>
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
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
    statusTabContainer: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        marginHorizontal: 15,
        marginVertical: 10,
        borderRadius: 16,
        padding: 4,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
        borderWidth: 1,
        borderColor: '#e5e5e5',
        height: 70,
    },

    statusTabItem: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 6,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 2,
        opacity: 0.8,
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowRadius: 2,
        elevation: 1,
    },

    selectedStatusTab: {
        opacity: 1,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 3
        },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 4,
        transform: [{ scale: 1.02 }],
    },

    statusTabLabel: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
        letterSpacing: 0.3,
    },

    statusFilterWrapper: {
        backgroundColor: '#ffffff',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#c8d69b',
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    statusFilterScrollContent: {
        paddingHorizontal: 15,
        paddingVertical: 5,
    },
    statusFilterItem: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
        marginRight: 8,
        minWidth: 60,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.75,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    selectedStatusFilter: {
        opacity: 1,
        borderColor: '#3971b8',
        borderWidth: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
        elevation: 2,
    },
    statusFilterLabel: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'center',
    },
    bookingsList: {
        flex: 1,
        padding: 15,
    },
    bookingCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
    },
    bookingHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    customerInfo: {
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
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
    },
    statusText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    bookingInfo: {
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    infoLabel: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    infoValue: {
        fontSize: 14,
        color: '#333',
        fontWeight: '600',
    },
    specialRequests: {
        marginBottom: 15,
        padding: 12,
        backgroundColor: 'rgb(249, 242, 207)',
        borderRadius: 8,
    },
    specialRequestsLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 6,
    },
    specialRequestsText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    actionButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        marginHorizontal: 4,
    },
    confirmButton: {
        backgroundColor: '#4caf50',
    },
    rejectButton: {
        backgroundColor: '#ff6b6b',
    },
    completeButton: {
        backgroundColor: '#3971b8',
    },
    buttonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 50,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20,
        width: '90%',
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    closeButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: 16,
        color: '#666',
    },
    detailSection: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    detailText: {
        fontSize: 14,
        color: '#666',
        marginBottom: 6,
        lineHeight: 20,
    },
});

export default BookingManagement;