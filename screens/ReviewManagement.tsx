import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    TextInput,
    Modal,
    Alert,
    ScrollView,
    Dimensions,
    ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { API_URL } from '@env';


const { width, height } = Dimensions.get('window');

interface Review {
    _id: string;
    restaurantId: string;
    restaurantName: string;
    userId: string;
    userName: string;
    userAvatar: string;
    rating: number;
    comment: string;
    photo?: string;
    createdAt: string;
    updatedAt: string;
}

interface RestaurantStats {
    name: string;
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
        1: number;
        2: number;
        3: number;
        4: number;
        5: number;
    };
}

interface AdminStatsResponse {
    totalReviews: number;
    averageRating: number;
    reviewsWithImages: number;
    ratingDistribution: {
        1: number;
        2: number;
        3: number;
        4: number;
        5: number;
    };
    restaurantStats: RestaurantStats[];
    dailyStats: Array<{
        _id: string;
        count: number;
        avgRating: number;
    }>;
}

interface PaginationInfo {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

// ✅ Thêm interface cho filtered summary từ API
interface FilteredSummary {
    totalReviews: number;
    averageRating: number;
    reviewsWithImages: number;
}

const ReviewManagement: React.FC = () => {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [filteredReviews, setFilteredReviews] = useState<Review[]>([]);
    const [searchText, setSearchText] = useState('');
    const [filterRating, setFilterRating] = useState<number | null>(null);
    const [filterRestaurant, setFilterRestaurant] = useState<string>('all');
    const [filterDate, setFilterDate] = useState<'all' | 'today' | 'week' | 'month'>('all');
    const [showStatsModal, setShowStatsModal] = useState(false);
    const [selectedImageModal, setSelectedImageModal] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState<PaginationInfo | null>(null);
    const [restaurants, setRestaurants] = useState<string[]>([]);
    const [adminStats, setAdminStats] = useState<AdminStatsResponse | null>(null);

    // ✅ Thêm state cho filtered summary
    const [filteredSummary, setFilteredSummary] = useState<FilteredSummary | null>(null);

    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        loadReviews();
    }, [searchText, filterRating, filterRestaurant, filterDate, currentPage]);

    const loadInitialData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                loadReviews(),
                loadRestaurants(),
                loadAdminStats(),
            ]);
        } catch (error) {
            console.error('❌ Error loading initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadReviews = async () => {
        try {
            const queryParams = new URLSearchParams({
                page: currentPage.toString(),
                limit: ITEMS_PER_PAGE.toString(),
                search: searchText,
                rating: filterRating ? filterRating.toString() : '',
                restaurant: filterRestaurant,
                dateFilter: filterDate,
                sortBy: 'createdAt',
                sortOrder: 'desc'
            });

            const response = await fetch(`${API_URL}/api/review/admin/all?${queryParams}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            setReviews(data.reviews);
            setFilteredReviews(data.reviews);
            setPagination(data.pagination);

            // ✅ Cập nhật filtered summary nếu API trả về
            if (data.filteredSummary) {
                setFilteredSummary(data.filteredSummary);
            } else {
                // ✅ Fallback: tính toán từ pagination nếu API chưa hỗ trợ
                const fallbackSummary = {
                    totalReviews: data.pagination?.totalCount || 0,
                    averageRating: 0, // Sẽ cần API hỗ trợ để có số chính xác
                    reviewsWithImages: 0 // Sẽ cần API hỗ trợ để có số chính xác
                };
                setFilteredSummary(fallbackSummary);
            }

        } catch (error) {
            console.error('❌ Error loading reviews:', error);
            Alert.alert('Lỗi', 'Không thể tải danh sách đánh giá. Vui lòng thử lại.');
        }
    };

    const loadRestaurants = async () => {
        try {
            const response = await fetch(`${API_URL}/api/review/admin/restaurants`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const restaurantList = await response.json();
            setRestaurants(restaurantList);

        } catch (error) {
            console.error('❌ Error loading restaurants:', error);
        }
    };

    const loadAdminStats = async () => {
        try {
            const response = await fetch(`${API_URL}/api/review/admin/stats`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const stats = await response.json();

            setAdminStats(stats);

        } catch (error) {
            console.error('❌ Error loading admin stats:', error);
        }
    };

    const handleDeleteReview = (reviewId: string) => {

        Alert.alert(
            'Xác nhận gỡ đánh giá',
            'Bạn có chắc chắn muốn gỡ đánh giá này?',
            [
                {
                    text: 'Hủy',
                    style: 'cancel',
                    onPress: () => console.log('❌ Delete cancelled')
                },
                {
                    text: 'Gỡ',
                    style: 'destructive',
                    onPress: () => deleteReview(reviewId),
                },
            ]
        );
    };

    const deleteReview = async (reviewId: string) => {
        try {
            const response = await fetch(`${API_URL}/api/review/admin/${reviewId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
            });


            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const result = await response.json();

            Alert.alert('Thành công', 'Đã gỡ đánh giá');

            // Reload reviews and stats after deletion
            await loadReviews();
            await loadAdminStats();

        } catch (error) {
            console.error('❌ Error deleting review:', error);
            Alert.alert('Lỗi', 'Không thể gỡ đánh giá. Vui lòng thử lại.');
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await loadInitialData();
        } finally {
            setRefreshing(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage);
    };

    // ✅ Cập nhật hàm tính toán để sử dụng filtered summary từ API
    const calculateDisplayStats = () => {
        if (filteredSummary) {
            // ✅ Sử dụng dữ liệu từ API (tổng của tất cả các trang)
            return {
                totalReviews: filteredSummary.totalReviews,
                averageRating: filteredSummary.averageRating.toFixed(1),
                reviewsWithImages: filteredSummary.reviewsWithImages
            };
        } else {
            // ✅ Fallback: tính từ trang hiện tại (như cũ)
            const totalReviews = filteredReviews.length;
            const averageRating = totalReviews > 0
                ? (filteredReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
                : '0.0';
            const reviewsWithImages = filteredReviews.filter(r => r.photo && r.photo !== '').length;

            return {
                totalReviews,
                averageRating,
                reviewsWithImages
            };
        }
    };

    const renderStars = (rating: number, size: number = 16) => {
        return (
            <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5]?.map((star) => (
                    <Icon
                        key={star}
                        name="star"
                        size={size}
                        color={star <= rating ? '#f7c844' : '#e9ecef'}
                    />
                ))}
            </View>
        );
    };

    const renderRatingDistribution = (distribution: RestaurantStats['ratingDistribution'], total: number) => {
        return (
            <View style={styles.distributionContainer}>
                {[5, 4, 3, 2, 1]?.map((star) => (
                    <View key={star} style={styles.distributionRow}>
                        <Text style={styles.distributionLabel}>{star}★</Text>
                        <View style={styles.distributionBar}>
                            <View
                                style={[
                                    styles.distributionFill,
                                    { width: `${total > 0 ? (distribution[star as keyof typeof distribution] / total) * 100 : 0}%` }
                                ]}
                            />
                        </View>
                        <Text style={styles.distributionCount}>
                            {distribution[star as keyof typeof distribution]}
                        </Text>
                    </View>
                ))}
            </View>
        );
    };

    const formatDate = (dateString: string) => {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('vi-VN');
        } catch (error) {
            console.warn('⚠️ Error formatting date:', dateString);
            return dateString;
        }
    };

    const renderReviewItem = ({ item }: { item: Review }) => (
        <View style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
                <View style={styles.userInfo}>
                    <Image
                        source={{
                            uri: item.userAvatar || 'https://via.placeholder.com/40'
                        }}
                        style={styles.userAvatar}
                        onError={() => console.warn('⚠️ Failed to load user avatar:', item.userAvatar)}
                    />
                    <View style={styles.userDetails}>
                        <Text style={styles.userName}>{item.userName}</Text>
                        <Text style={styles.restaurantName}>{item.restaurantName}</Text>
                    </View>
                </View>
                <View style={styles.reviewMeta}>
                    {renderStars(item.rating)}
                    <Text style={styles.reviewDate}>{formatDate(item.createdAt)}</Text>
                </View>
            </View>

            <Text style={styles.reviewComment}>{item.comment}</Text>

            {item.photo && item.photo !== '' && (
                <TouchableOpacity
                    style={styles.reviewImageContainer}
                    onPress={() => {
                        setSelectedImageModal(item.photo!);
                    }}
                >
                    <Image
                        source={{ uri: item.photo }}
                        style={styles.reviewImage}
                        onError={() => console.warn('⚠️ Failed to load review image:', item.photo)}
                    />
                    <View style={styles.imageOverlay}>
                        <Icon name="zoom-in" size={24} color="#fff" />
                    </View>
                </TouchableOpacity>
            )}

            <View style={styles.reviewActions}>
                <View style={styles.reviewStats}>
                    <Text style={styles.reviewId}>ID: {item._id.slice(-6)}</Text>
                </View>

                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteReview(item._id)}
                >
                    <Icon name="delete" size={18} color="#FF6B6B" />
                    <Text style={styles.deleteButtonText}>Gỡ</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderPagination = () => {
        if (!pagination || pagination.totalPages <= 1) return null;

        return (
            <View style={styles.paginationContainer}>
                <TouchableOpacity
                    style={[styles.paginationButton, !pagination.hasPrevPage && styles.disabledButton]}
                    onPress={() => pagination.hasPrevPage && handlePageChange(currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                >
                    <Icon name="chevron-left" size={20} color={pagination.hasPrevPage ? '#007bff' : '#ccc'} />
                </TouchableOpacity>

                <Text style={styles.paginationText}>
                    Trang {pagination.currentPage} / {pagination.totalPages}
                    ({pagination.totalCount} đánh giá)
                </Text>

                <TouchableOpacity
                    style={[styles.paginationButton, !pagination.hasNextPage && styles.disabledButton]}
                    onPress={() => pagination.hasNextPage && handlePageChange(currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                >
                    <Icon name="chevron-right" size={20} color={pagination.hasNextPage ? '#007bff' : '#ccc'} />
                </TouchableOpacity>
            </View>
        );
    };

    const displayStats = calculateDisplayStats();

    if (loading && reviews.length === 0) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color="#007bff" />
                <Text style={styles.loadingText}>Đang tải dữ liệu...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Quản lý Đánh giá</Text>
            </View>

            {/* Search and Filters */}
            <View style={styles.searchSection}>
                <View style={styles.searchBar}>
                    <Icon name="search" size={20} color="#666" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm kiếm đánh giá, quán, người dùng..."
                        value={searchText}
                        onChangeText={(text) => {
                            setSearchText(text);
                            setCurrentPage(1); // Reset to first page when searching
                        }}
                    />
                </View>

                {/* Rating Filter */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                    <TouchableOpacity
                        style={[styles.filterButton, !filterRating && styles.activeFilter]}
                        onPress={() => {
                            setFilterRating(null);
                            setCurrentPage(1);
                        }}
                    >
                        <Text style={[styles.filterText, !filterRating && styles.activeFilterText]}>
                            Tất cả
                        </Text>
                    </TouchableOpacity>

                    {[5, 4, 3, 2, 1]?.map((rating) => (
                        <TouchableOpacity
                            key={rating}
                            style={[styles.filterButton, filterRating === rating && styles.activeFilter]}
                            onPress={() => {
                                setFilterRating(rating);
                                setCurrentPage(1);
                            }}
                        >
                            <Icon name="star" size={16} color={filterRating === rating ? '#fff' : '#f7c844'} />
                            <Text style={[styles.filterText, filterRating === rating && styles.activeFilterText]}>
                                {rating}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Restaurant Filter */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                    <TouchableOpacity
                        style={[styles.filterButton, filterRestaurant === 'all' && styles.activeFilter]}
                        onPress={() => {
                            setFilterRestaurant('all');
                            setCurrentPage(1);
                        }}
                    >
                        <Text style={[styles.filterText, filterRestaurant === 'all' && styles.activeFilterText]}>
                            Tất cả quán
                        </Text>
                    </TouchableOpacity>

                    {restaurants?.map((restaurant) => (
                        <TouchableOpacity
                            key={restaurant}
                            style={[styles.filterButton, filterRestaurant === restaurant && styles.activeFilter]}
                            onPress={() => {
                                setFilterRestaurant(restaurant);
                                setCurrentPage(1);
                            }}
                        >
                            <Text style={[styles.filterText, filterRestaurant === restaurant && styles.activeFilterText]}>
                                {restaurant}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Date Filter */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                    {[
                        { key: 'all', label: 'Tất cả' },
                        { key: 'today', label: 'Hôm nay' },
                        { key: 'week', label: 'Tuần này' },
                        { key: 'month', label: 'Tháng này' },
                    ]?.map((dateFilter) => (
                        <TouchableOpacity
                            key={dateFilter.key}
                            style={[styles.filterButton, filterDate === dateFilter.key && styles.activeFilter]}
                            onPress={() => {
                                setFilterDate(dateFilter.key as typeof filterDate);
                                setCurrentPage(1);
                            }}
                        >
                            <Text style={[styles.filterText, filterDate === dateFilter.key && styles.activeFilterText]}>
                                {dateFilter.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* ✅ Stats Summary - Hiện giờ hiển thị tổng của tất cả các trang */}
            <View style={styles.summarySection}>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryNumber}>{displayStats.totalReviews}</Text>
                    <Text style={styles.summaryLabel}>Tổng đánh giá</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryNumber}>{displayStats.averageRating}</Text>
                    <Text style={styles.summaryLabel}>Điểm TB</Text>
                </View>
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryNumber}>{displayStats.reviewsWithImages}</Text>
                    <Text style={styles.summaryLabel}>Có hình ảnh</Text>
                </View>
            </View>

            {/* Reviews List */}
            <FlatList
                data={filteredReviews}
                renderItem={renderReviewItem}
                keyExtractor={(item) => item._id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContainer}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Icon name="rate-review" size={64} color="#ccc" />
                        <Text style={styles.emptyText}>Không có đánh giá nào</Text>
                    </View>
                }
                ListFooterComponent={renderPagination}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#fbfcee',
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
        marginTop: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3971b8',
    },
    statsButton: {
        backgroundColor: '#4CAF50',
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    searchSection: {
        backgroundColor: '#fff',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        paddingHorizontal: 15,
        marginBottom: 15,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        paddingLeft: 10,
        fontSize: 16,
        color: '#2c3e50',
    },
    filterContainer: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 10,
        backgroundColor: '#f8f9fa',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#e9ecef',
    },
    activeFilter: {
        backgroundColor: '#3971b8',
        borderColor: '#3971b8',
    },
    filterText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
        marginLeft: 4,
    },
    activeFilterText: {
        color: '#fff',
    },
    summarySection: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    summaryCard: {
        flex: 1,
        alignItems: 'center',
    },
    summaryNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3971b8',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    listContainer: {
        padding: 15,
    },
    reviewCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
        elevation: 2,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    userAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    userDetails: {
        flex: 1,
    },
    userName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2c3e50',
    },
    restaurantName: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    reviewMeta: {
        alignItems: 'flex-end',
    },
    starsContainer: {
        flexDirection: 'row',
        marginBottom: 4,
    },
    reviewDate: {
        fontSize: 12,
        color: '#999',
    },
    reviewComment: {
        fontSize: 15,
        lineHeight: 22,
        color: '#2c3e50',
        marginBottom: 10,
    },
    reviewImageContainer: {
        position: 'relative',
        marginBottom: 10,
    },
    reviewImage: {
        width: '100%',
        height: 200,
        borderRadius: 8,
        backgroundColor: '#f8f9fa',
    },
    imageOverlay: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 20,
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    reviewActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#f8f9fa',
    },
    reviewStats: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 4,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#ffe6e6',
    },
    deleteButtonText: {
        fontSize: 14,
        color: '#FF6B6B',
        marginLeft: 4,
        fontWeight: '500',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 50,
    },
    emptyText: {
        fontSize: 16,
        color: '#bdc3c7',
        marginTop: 10,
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
        maxHeight: height * 0.8,
        width: width * 0.9,
        maxWidth: 600,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e9ecef',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2c3e50',
    },
    statsContainer: {
        padding: 20,
    },
    statCard: {
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        padding: 15,
        marginBottom: 15,
    },
    statHeader: {
        marginBottom: 15,
    },
    statRestaurantName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2c3e50',
        marginBottom: 8,
    },
    statRating: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statRatingText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 8,
    },
    distributionContainer: {
        gap: 8,
    },
    distributionRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    distributionLabel: {
        width: 30,
        fontSize: 14,
        color: '#666',
    },
    distributionBar: {
        flex: 1,
        height: 8,
        backgroundColor: '#e9ecef',
        borderRadius: 4,
        marginHorizontal: 10,
        overflow: 'hidden',
    },
    distributionFill: {
        height: '100%',
        backgroundColor: '#f7c844',
        borderRadius: 4,
    },
    distributionCount: {
        width: 25,
        textAlign: 'right',
        fontSize: 12,
        color: '#666',
    },
    imageModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageModalClose: {
        position: 'absolute',
        top: 50,
        right: 20,
        zIndex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 25,
        width: 50,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullScreenImage: {
        width: width * 0.9,
        height: height * 0.7,
    },

    //add
    // Loading and centering styles
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: '#666',
        marginTop: 15,
        fontWeight: '500',
        textAlign: 'center',
    },
    // Pagination styles
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 15,
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        marginTop: 15,
        marginHorizontal: 15,
        marginBottom: 10,
    },
    paginationButton: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 12,
        marginHorizontal: 8,
        borderWidth: 1,
        borderColor: '#e9ecef',
        elevation: 1,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    disabledButton: {
        backgroundColor: '#f8f9fa',
        borderColor: '#e9ecef',
        opacity: 0.5,
    },
    paginationText: {
        fontSize: 14,
        color: '#2c3e50',
        fontWeight: '600',
        textAlign: 'center',
        minWidth: 150,
        paddingHorizontal: 10,
    },
    // Review ID style
    reviewId: {
        fontSize: 12,
        color: '#999',
        fontFamily: 'monospace',
        backgroundColor: '#f8f9fa',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#e9ecef',
        overflow: 'hidden',
    },
});

export default ReviewManagement;