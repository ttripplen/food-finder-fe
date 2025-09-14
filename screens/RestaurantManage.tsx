import { API_URL } from '@env';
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
    Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width, height } = Dimensions.get('window');

interface Restaurant {
    _id: string;
    name: string;
    area: string;
    type: 'cafe' | 'restaurant';
    status: 'visible' | 'hidden';
    image: string;
    description: string;
    address: string;
    latitude: number;
    longitude: number;
    createdDate: string;
    rating?: number;
    reviewCount?: number;
}

const RestaurantManage: React.FC = () => {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);
    const [searchText, setSearchText] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'cafe' | 'restaurant'>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | 'visible' | 'hidden'>('all');
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
    const [showMapModal, setShowMapModal] = useState(false);
    const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
    const [loading, setLoading] = useState(false);

    // Form state
    const [formData, setFormData] = useState<Partial<Restaurant>>({
        name: '',
        area: '',
        type: 'cafe',
        status: 'visible',
        image: '',
        description: '',
        address: '',
        latitude: 10.7769,
        longitude: 106.7009,
    });

    useEffect(() => {
        fetchRestaurants();
    }, []);

    useEffect(() => {
        filterRestaurants();
    }, [searchText, filterType, filterStatus, restaurants]);

    const fetchRestaurants = async () => {
        try {
            setLoading(true);

            const queryParams = new URLSearchParams();

            if (filterType !== 'all') {
                queryParams.append('type', filterType);
            }

            if (filterStatus !== 'all') {
                queryParams.append('status', filterStatus);
            }

            const url = `${API_URL}/api/restaurants/admin?${queryParams}`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    // Thêm các headers khác nếu cần (như authorization)
                    // 'Authorization': `Bearer ${token}`,
                },
            });


            // Log response text trước khi parse JSON
            const responseText = await response.text();

            if (!response.ok) {
                console.error('Response not ok:', {
                    status: response.status,
                    statusText: response.statusText,
                    url: url,
                    responseText: responseText
                });
                throw new Error(`HTTP ${response.status}: ${response.statusText} - ${responseText}`);
            }

            let data;
            try {
                data = JSON.parse(responseText);

                if (Array.isArray(data)) {
                    data.forEach((restaurant, index) => {
                        console.log(`Restaurant ${index}:`, {
                            id: restaurant._id,
                            name: restaurant.name,
                            area: restaurant.area,
                            type: restaurant.type,
                            status: restaurant.status
                        });
                    });
                }
            } catch (parseError: any) {
                throw new Error(`Failed to parse JSON response: ${parseError.message}`);
            }

            setRestaurants(data);

        } catch (error: any) {

            // Kiểm tra loại lỗi cụ thể
            if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
                Alert.alert('Lỗi mạng', 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối internet.');
            } else if (error.message.includes('Failed to fetch')) {
                Alert.alert('Lỗi kết nối', 'Không thể tải dữ liệu. Vui lòng thử lại sau.');
            } else {
                Alert.alert('Lỗi', `Không thể tải danh sách quán: ${error.message}`);
            }
        } finally {
            setLoading(false);
        }
    };

    const filterRestaurants = () => {
        let filtered = restaurants;

        // Filter by search text
        if (searchText) {
            const beforeFilter = filtered.length;
            filtered = filtered.filter(restaurant =>
                restaurant.name.toLowerCase().includes(searchText.toLowerCase()) ||
                restaurant.area.toLowerCase().includes(searchText.toLowerCase())
            );
        }

        // Filter by type
        if (filterType !== 'all') {
            const beforeFilter = filtered.length;
            filtered = filtered.filter(restaurant => restaurant.type === filterType);
        }

        // Filter by status
        if (filterStatus !== 'all') {
            const beforeFilter = filtered.length;
            filtered = filtered.filter(restaurant => restaurant.status === filterStatus);
        }

        setFilteredRestaurants(filtered);
    };

    const handleAdd = async () => {

        if (!formData.name || !formData.area || !formData.address) {
            Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin bắt buộc');
            return;
        }

        try {
            setLoading(true);
            const requestBody = {
                ...formData,
                image: formData.image || 'https://via.placeholder.com/150',
            };

            const url = `${API_URL}/api/restaurants/admin`;

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });


            const responseText = await response.text();

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                throw new Error(`Invalid JSON response: ${responseText}`);
            }

            if (!response.ok) {
                console.error('Add request failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: data
                });
                throw new Error(data.message || `HTTP ${response.status}: Failed to create restaurant`);
            }

            Alert.alert('Thành công', data.message || 'Đã thêm quán mới');
            resetForm();
            setShowAddModal(false);
            fetchRestaurants();
        } catch (error: any) {
            Alert.alert('Lỗi', `Không thể thêm quán mới: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (restaurant: Restaurant) => {

        setEditingRestaurant(restaurant);
        setFormData({
            name: restaurant.name,
            area: restaurant.area,
            type: restaurant.type,
            status: restaurant.status,
            image: restaurant.image,
            description: restaurant.description,
            address: restaurant.address,
            latitude: restaurant.latitude,
            longitude: restaurant.longitude,
        });
        setShowAddModal(true);
    };

    const handleUpdate = async () => {

        if (!formData.name || !formData.area || !formData.address) {
            Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin bắt buộc');
            return;
        }

        if (!editingRestaurant) {
            return;
        }

        try {
            setLoading(true);
            const url = `${API_URL}/api/restaurants/admin/${editingRestaurant._id}`;

            const response = await fetch(url, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });


            const responseText = await response.text();

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                throw new Error(`Invalid JSON response: ${responseText}`);
            }

            if (!response.ok) {
                console.error('Update request failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: data
                });
                throw new Error(data.message || `HTTP ${response.status}: Failed to update restaurant`);
            }

            Alert.alert('Thành công', data.message || 'Đã cập nhật thông tin quán');
            resetForm();
            setShowAddModal(false);
            setEditingRestaurant(null);
            fetchRestaurants();
        } catch (error: any) {
            Alert.alert('Lỗi', `Không thể cập nhật thông tin quán: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id: string) => {

        Alert.alert(
            'Xác nhận xóa',
            'Bạn có chắc chắn muốn xóa quán này?',
            [
                { text: 'Hủy', style: 'cancel' },
                {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setLoading(true);
                            const url = `${API_URL}/api/restaurants/admin/${id}`;

                            const response = await fetch(url, {
                                method: 'DELETE',
                            });


                            const responseText = await response.text();

                            let data;
                            try {
                                data = JSON.parse(responseText);
                            } catch (parseError) {
                                throw new Error(`Invalid JSON response: ${responseText}`);
                            }

                            if (!response.ok) {
                                console.error('Delete request failed:', {
                                    status: response.status,
                                    statusText: response.statusText,
                                    data: data
                                });
                                throw new Error(data.message || `HTTP ${response.status}: Failed to delete restaurant`);
                            }

                            Alert.alert('Thành công', data.message || 'Đã xóa quán');
                            fetchRestaurants();
                        } catch (error: any) {
                            Alert.alert('Lỗi', `Không thể xóa quán: ${error.message}`);
                        } finally {
                            setLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const toggleStatus = async (id: string) => {

        try {
            setLoading(true);
            const url = `${API_URL}/api/restaurants/admin/${id}/toggle-status`;

            const response = await fetch(url, {
                method: 'PATCH',
            });


            const responseText = await response.text();

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                throw new Error(`Invalid JSON response: ${responseText}`);
            }

            if (!response.ok) {
                console.error('Toggle status request failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: data
                });
                throw new Error(data.message || `HTTP ${response.status}: Failed to toggle status`);
            }

            fetchRestaurants();
        } catch (error: any) {
            Alert.alert('Lỗi', `Không thể thay đổi trạng thái: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        console.log('=== Resetting form ===');
        setFormData({
            name: '',
            area: '',
            type: 'cafe',
            status: 'visible',
            image: '',
            description: '',
            address: '',
            latitude: 10.7769,
            longitude: 106.7009,
        });
    };

    const showOnMap = (restaurant: Restaurant) => {
        setSelectedRestaurant(restaurant);
        setShowMapModal(true);
    };

    const updateCoordinates = async (latitude: number, longitude: number) => {

        if (!selectedRestaurant) {
            return;
        }

        try {
            setLoading(true);
            const url = `${API_URL}/api/restaurants/admin/${selectedRestaurant._id}`;

            const requestBody = {
                ...selectedRestaurant,
                latitude,
                longitude,
            };

            const response = await fetch(url, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });


            const responseText = await response.text();

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                throw new Error(`Invalid JSON response: ${responseText}`);
            }

            if (!response.ok) {
                console.error('Update coordinates request failed:', {
                    status: response.status,
                    statusText: response.statusText,
                    data: data
                });
                throw new Error(data.message || `HTTP ${response.status}: Failed to update coordinates`);
            }

            Alert.alert('Thành công', 'Đã cập nhật tọa độ');
            fetchRestaurants();
            setShowMapModal(false);
        } catch (error: any) {
            Alert.alert('Lỗi', `Không thể cập nhật tọa độ: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const renderRestaurantItem = ({ item }: { item: Restaurant }) => (
        <View style={styles.restaurantCard}>
            <Image source={{ uri: item.image }} style={styles.restaurantImage} />
            <View style={styles.restaurantInfo}>
                <View style={styles.restaurantHeader}>
                    <Text style={styles.restaurantName}>{item.name}</Text>
                    <View style={styles.statusContainer}>
                        <Switch
                            value={item.status === 'visible'}
                            onValueChange={() => toggleStatus(item._id)}
                            trackColor={{ false: '#ff4757', true: '#4caf50' }}
                            thumbColor="#fff"
                            disabled={loading}
                        />
                    </View>
                </View>

                <View style={styles.restaurantDetails}>
                    <View style={styles.detailRow}>
                        <Icon name="location-on" size={16} color="#666" />
                        <Text style={styles.detailText}>{item.area}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Icon name={item.type === 'cafe' ? 'local-cafe' : 'restaurant'} size={16} color="#666" />
                        <Text style={styles.detailText}>{item.type === 'cafe' ? 'Café' : 'Nhà hàng'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Icon name="access-time" size={16} color="#666" />
                        <Text style={styles.detailText}>
                            Tạo: {new Date(item.createdDate).toLocaleDateString('vi-VN')}
                        </Text>
                    </View>
                </View>

                <Text style={styles.restaurantDescription} numberOfLines={2}>
                    {item.description}
                </Text>

                <View style={styles.actionButtons}>
                    <TouchableOpacity
                        style={[styles.actionButton, styles.mapButton]}
                        onPress={() => showOnMap(item)}
                        disabled={loading}
                    >
                        <Icon name="map" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Bản đồ</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionButton, styles.editButton]}
                        onPress={() => handleEdit(item)}
                        disabled={loading}
                    >
                        <Icon name="edit" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Sửa</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionButton, styles.deleteButton]}
                        onPress={() => handleDelete(item._id)}
                        disabled={loading}
                    >
                        <Icon name="delete" size={18} color="#fff" />
                        <Text style={styles.actionButtonText}>Xóa</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Quản lý Quán</Text>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => setShowAddModal(true)}
                    disabled={loading}
                >
                    <Icon name="add" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* Search and Filters */}
            <View style={styles.searchSection}>
                <View style={styles.searchBar}>
                    <Icon name="search" size={20} color="#666" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm kiếm theo tên, khu vực..."
                        value={searchText}
                        onChangeText={setSearchText}
                    />
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
                    <TouchableOpacity
                        style={[styles.filterButton, filterType === 'all' && styles.activeFilter]}
                        onPress={() => setFilterType('all')}
                    >
                        <Text style={[styles.filterText, filterType === 'all' && styles.activeFilterText]}>
                            Tất cả
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterButton, filterType === 'cafe' && styles.activeFilter]}
                        onPress={() => setFilterType('cafe')}
                    >
                        <Text style={[styles.filterText, filterType === 'cafe' && styles.activeFilterText]}>
                            Café
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterButton, filterType === 'restaurant' && styles.activeFilter]}
                        onPress={() => setFilterType('restaurant')}
                    >
                        <Text style={[styles.filterText, filterType === 'restaurant' && styles.activeFilterText]}>
                            Nhà hàng
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterButton, filterStatus === 'visible' && styles.activeFilter]}
                        onPress={() => setFilterStatus(filterStatus === 'visible' ? 'all' : 'visible')}
                    >
                        <Text style={[styles.filterText, filterStatus === 'visible' && styles.activeFilterText]}>
                            Đang hiển thị
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.filterButton, filterStatus === 'hidden' && styles.activeFilter]}
                        onPress={() => setFilterStatus(filterStatus === 'hidden' ? 'all' : 'hidden')}
                    >
                        <Text style={[styles.filterText, filterStatus === 'hidden' && styles.activeFilterText]}>
                            Đã ẩn
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>

            {/* Restaurant List */}
            <FlatList
                data={filteredRestaurants}
                renderItem={renderRestaurantItem}
                keyExtractor={(item) => item._id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContainer}
                refreshing={loading}
                onRefresh={fetchRestaurants}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Icon name="store" size={64} color="#ccc" />
                        <Text style={styles.emptyText}>Không có quán nào</Text>
                    </View>
                }
            />

            {/* Add/Edit Modal */}
            <Modal
                visible={showAddModal}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setShowAddModal(false);
                    setEditingRestaurant(null);
                    resetForm();
                }}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>
                                    {editingRestaurant ? 'Sửa thông tin quán' : 'Thêm quán mới'}
                                </Text>
                                <TouchableOpacity
                                    onPress={() => {
                                        setShowAddModal(false);
                                        setEditingRestaurant(null);
                                        resetForm();
                                    }}
                                >
                                    <Icon name="close" size={24} color="#666" />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Tên quán *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.name}
                                    onChangeText={(text) => setFormData({ ...formData, name: text })}
                                    placeholder="Nhập tên quán"
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Khu vực *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.area}
                                    onChangeText={(text) => setFormData({ ...formData, area: text })}
                                    placeholder="Ví dụ: Quận 1, Quận 3..."
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Loại hình</Text>
                                <View style={styles.typeSelector}>
                                    <TouchableOpacity
                                        style={[styles.typeButton, formData.type === 'cafe' && styles.activeType]}
                                        onPress={() => setFormData({ ...formData, type: 'cafe' })}
                                    >
                                        <Icon name="local-cafe" size={20} color={formData.type === 'cafe' ? '#fff' : '#666'} />
                                        <Text style={[styles.typeText, formData.type === 'cafe' && styles.activeTypeText]}>
                                            Café
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.typeButton, formData.type === 'restaurant' && styles.activeType]}
                                        onPress={() => setFormData({ ...formData, type: 'restaurant' })}
                                    >
                                        <Icon name="restaurant" size={20} color={formData.type === 'restaurant' ? '#fff' : '#666'} />
                                        <Text style={[styles.typeText, formData.type === 'restaurant' && styles.activeTypeText]}>
                                            Nhà hàng
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Địa chỉ *</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.address}
                                    onChangeText={(text) => setFormData({ ...formData, address: text })}
                                    placeholder="Nhập địa chỉ đầy đủ"
                                    multiline
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Mô tả</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    value={formData.description}
                                    onChangeText={(text) => setFormData({ ...formData, description: text })}
                                    placeholder="Mô tả về quán"
                                    multiline
                                    numberOfLines={3}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>URL Hình ảnh</Text>
                                <TextInput
                                    style={styles.input}
                                    value={formData.image}
                                    onChangeText={(text) => setFormData({ ...formData, image: text })}
                                    placeholder="https://example.com/image.jpg"
                                />
                            </View>

                            <View style={styles.coordinatesGroup}>
                                <View style={[styles.formGroup, { flex: 1, marginRight: 10 }]}>
                                    <Text style={styles.label}>Vĩ độ</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={formData.latitude?.toString()}
                                        onChangeText={(text) => setFormData({ ...formData, latitude: parseFloat(text) || 0 })}
                                        placeholder="10.7769"
                                        keyboardType="numeric"
                                    />
                                </View>

                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Kinh độ</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={formData.longitude?.toString()}
                                        onChangeText={(text) => setFormData({ ...formData, longitude: parseFloat(text) || 0 })}
                                        placeholder="106.7009"
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.modalActions}>
                                <TouchableOpacity
                                    style={[styles.modalButton, styles.cancelButton]}
                                    onPress={() => {
                                        setShowAddModal(false);
                                        setEditingRestaurant(null);
                                        resetForm();
                                    }}
                                >
                                    <Text style={styles.cancelButtonText}>Hủy</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.modalButton, styles.saveButton]}
                                    onPress={editingRestaurant ? handleUpdate : handleAdd}
                                    disabled={loading}
                                >
                                    <Text style={styles.saveButtonText}>
                                        {editingRestaurant ? 'Cập nhật' : 'Thêm mới'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Map Modal */}
            <Modal
                visible={showMapModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowMapModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.mapModalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Vị trí: {selectedRestaurant?.name}</Text>
                            <TouchableOpacity onPress={() => setShowMapModal(false)}>
                                <Icon name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.mapPlaceholder}>
                            <Icon name="map" size={64} color="#ccc" />
                            <Text style={styles.mapText}>Bản đồ sẽ hiển thị tại đây</Text>
                            <Text style={styles.coordinatesText}>
                                Tọa độ: {selectedRestaurant?.latitude}, {selectedRestaurant?.longitude}
                            </Text>
                            <Text style={styles.addressText}>
                                {selectedRestaurant?.address}
                            </Text>
                        </View>

                        {/* Coordinate Update Section */}
                        <View style={styles.coordinateUpdateSection}>
                            <Text style={styles.sectionTitle}>Cập nhật tọa độ</Text>
                            <View style={styles.coordinateInputs}>
                                <View style={styles.coordinateInput}>
                                    <Text style={styles.coordinateLabel}>Vĩ độ:</Text>
                                    <TextInput
                                        style={styles.coordinateTextInput}
                                        value={selectedRestaurant?.latitude.toString()}
                                        onChangeText={(text) => {
                                            if (selectedRestaurant) {
                                                setSelectedRestaurant({
                                                    ...selectedRestaurant,
                                                    latitude: parseFloat(text) || 0
                                                });
                                            }
                                        }}
                                        keyboardType="numeric"
                                        placeholder="10.7769"
                                    />
                                </View>
                                <View style={styles.coordinateInput}>
                                    <Text style={styles.coordinateLabel}>Kinh độ:</Text>
                                    <TextInput
                                        style={styles.coordinateTextInput}
                                        value={selectedRestaurant?.longitude.toString()}
                                        onChangeText={(text) => {
                                            if (selectedRestaurant) {
                                                setSelectedRestaurant({
                                                    ...selectedRestaurant,
                                                    longitude: parseFloat(text) || 0
                                                });
                                            }
                                        }}
                                        keyboardType="numeric"
                                        placeholder="106.7009"
                                    />
                                </View>
                            </View>
                            <TouchableOpacity
                                style={styles.updateCoordinatesButton}
                                onPress={() => {
                                    if (selectedRestaurant) {
                                        updateCoordinates(selectedRestaurant.latitude, selectedRestaurant.longitude);
                                    }
                                }}
                                disabled={loading}
                            >
                                <Text style={styles.updateCoordinatesText}>Cập nhật tọa độ</Text>
                            </TouchableOpacity>
                        </View>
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#fbfcee',
        borderBottomWidth: 1,
        marginTop: 20,
        borderBottomColor: '#e9ecef',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3971b8',
    },
    addButton: {
        backgroundColor: '#3971b8',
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
        color: '#3971b8',
    },
    filterContainer: {
        flexDirection: 'row',
    },
    filterButton: {
        paddingHorizontal: 16,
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
    },
    activeFilterText: {
        color: '#fff',
    },
    listContainer: {
        padding: 15,
    },
    restaurantCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 15,
        elevation: 2,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        overflow: 'hidden',
    },
    restaurantImage: {
        width: '100%',
        height: 120,
        backgroundColor: '#f8f9fa',
    },
    restaurantInfo: {
        padding: 15,
    },
    restaurantHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    restaurantName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3971b8',
        flex: 1,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    restaurantDetails: {
        marginBottom: 10,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
    },
    detailText: {
        marginLeft: 8,
        fontSize: 14,
        color: '#666',
    },
    restaurantDescription: {
        fontSize: 14,
        color: '#7f8c8d',
        marginBottom: 15,
        lineHeight: 20,
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        flex: 0.3,
        justifyContent: 'center',
    },
    mapButton: {
        backgroundColor: '#4CAF50',
    },
    editButton: {
        backgroundColor: '#f7c844',
    },
    deleteButton: {
        backgroundColor: '#FF6B6B',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 4,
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
        maxWidth: 500,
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
        color: '#3971b8',
    },
    formGroup: {
        marginBottom: 20,
        paddingHorizontal: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#3971b8',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#e9ecef',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 16,
        backgroundColor: '#fff',
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    typeSelector: {
        flexDirection: 'row',
        gap: 10,
    },
    typeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#e9ecef',
        borderRadius: 8,
        backgroundColor: '#f8f9fa',
    },
    activeType: {
        backgroundColor: '#3971b8',
        borderColor: '#3971b8',
    },
    typeText: {
        marginLeft: 8,
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    activeTypeText: {
        color: '#fff',
    },
    coordinatesGroup: {
        flexDirection: 'row',
        paddingHorizontal: 20,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#e9ecef',
    },
    modalButton: {
        flex: 0.45,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#f8f9fa',
        borderWidth: 1,
        borderColor: '#e9ecef',
    },
    saveButton: {
        backgroundColor: '#4caf50',
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    mapModalContent: {
        backgroundColor: '#fff',
        borderRadius: 12,
        width: width * 0.9,
        maxWidth: 600,
        height: height * 0.6,
    },
    mapPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        margin: 20,
        borderRadius: 8,
    },
    mapText: {
        fontSize: 16,
        color: '#bdc3c7',
        marginTop: 10,
    },
    coordinatesText: {
        fontSize: 14,
        color: '#7f8c8d',
        marginTop: 10,
        fontFamily: 'monospace',
    },
    addressText: {
        fontSize: 14,
        color: '#3971b8',
        marginTop: 5,
        textAlign: 'center',
        paddingHorizontal: 20,
    },

    coordinateUpdateSection: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#e9ecef',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#2c3e50',
        marginBottom: 15,
    },
    coordinateInputs: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    coordinateInput: {
        flex: 1,
        marginHorizontal: 5,
    },
    coordinateLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#2c3e50',
        marginBottom: 5,
    },
    coordinateTextInput: {
        borderWidth: 1,
        borderColor: '#e9ecef',
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 10,
        fontSize: 16,
        color: '#2c3e50',
        backgroundColor: '#f8f9fa',
    },
    updateCoordinatesButton: {
        backgroundColor: '#17a2b8',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    updateCoordinatesText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
});

export default RestaurantManage;