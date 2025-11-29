import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TextInput, FlatList, Platform, Linking, Animated, ActivityIndicator, ScrollView } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import locationService from '../../services/locationService';

interface SuggestionItem {
	id: string;
	title: string;
	subtitle?: string;
	latitude: number;
	longitude: number;
}

interface MapPickerProps {
	visible: boolean;
	onClose: () => void;
	onSelect: (params: { address: string; latitude: number; longitude: number }) => void;
	initialAddress?: string;
	initialLatitude?: number;
	initialLongitude?: number;
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delayMs);
		return () => clearTimeout(timeout);
	}, [value, delayMs]);
	return debounced;
}

export function MapPicker({ visible, onClose, onSelect, initialAddress, initialLatitude, initialLongitude }: MapPickerProps) {
	const [query, setQuery] = useState(initialAddress ?? '');
	const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
	const [selectedCoord, setSelectedCoord] = useState<{ latitude: number; longitude: number } | null>(
		initialLatitude && initialLongitude ? { latitude: initialLatitude, longitude: initialLongitude } : null
	);
	const [selectedAddress, setSelectedAddress] = useState<string | null>(initialAddress ?? null);
	const [isSearching, setIsSearching] = useState(false);
	const [searchError, setSearchError] = useState<string | null>(null);

	// Animation values
	const slideAnim = useRef(new Animated.Value(400)).current;
	const fadeAnim = useRef(new Animated.Value(0)).current;

	// Trigger animations when modal opens
	useEffect(() => {
		if (visible) {
			slideAnim.setValue(400);
			fadeAnim.setValue(0);
			Animated.parallel([
				Animated.spring(slideAnim, {
					toValue: 0,
					tension: 65,
					friction: 11,
					useNativeDriver: true,
				}),
				Animated.timing(fadeAnim, {
					toValue: 1,
					duration: 300,
					useNativeDriver: true,
				}),
			]).start();
		}
	}, [visible]);

	const debouncedQuery = useDebouncedValue(query, 350);

	useEffect(() => {
		let isCancelled = false;
		async function run() {
			if (!debouncedQuery || debouncedQuery.trim().length < 2) {
				if (!isCancelled) {
					setSuggestions([]);
					setIsSearching(false);
					setSearchError(null);
				}
				return;
			}
			
			setIsSearching(true);
			setSearchError(null);
			
			try {
				console.log('🔍 Searching for:', debouncedQuery.trim());
				const response = await locationService.searchLocations(debouncedQuery.trim(), 15);
				if (isCancelled) return;

				console.log('📡 Full search response:', JSON.stringify(response, null, 2));
				console.log('📍 Response status:', response?.status);
				console.log('📍 Response results:', response?.results);

				// Handle the response structure: { status, results, data: { locations: [...] } }
				// The API returns: { status, data: { locations: [...] } }
				const locations = response?.data?.data?.locations || response?.data?.locations || [];
				console.log('📌 Locations array length:', locations.length);
				console.log('📌 First location:', locations[0]);

				const normalized: SuggestionItem[] = locations.map((r: any, idx: number) => ({
					id: String(r.place_id ?? idx),
					title: r.display_name?.split(',')[0] || 'Unknown', // First part of display_name
					subtitle: r.display_name || '', // Full display_name as subtitle
					latitude: parseFloat(r.lat) || 0,
					longitude: parseFloat(r.lon) || 0,
				}));

				const validSuggestions = normalized.filter(s => !!s.latitude && !!s.longitude);
				console.log('✅ Valid suggestions count:', validSuggestions.length);
				console.log('✅ Valid suggestions:', validSuggestions);
				setSuggestions(validSuggestions);
				console.log('🔍 Setting isSearching to false');
			} catch (e: any) {
				console.log('❌ Location search error:', e);
				console.log('❌ Error message:', e?.message);
				console.log('❌ Error response:', e?.response?.data);
				console.log('❌ Error status:', e?.response?.status);
				if (!isCancelled) {
					setSearchError('Failed to search locations. Please try again.');
					setSuggestions([]);
				}
			} finally {
				if (!isCancelled) {
					setIsSearching(false);
				}
			}
		}
		run();
		return () => {
			isCancelled = true;
		};
	}, [debouncedQuery]);

	const handlePickSuggestion = useCallback((item: SuggestionItem) => {
		setSelectedCoord({ latitude: item.latitude, longitude: item.longitude });
		setSelectedAddress(item.subtitle ? `${item.title}, ${item.subtitle}` : item.title);
		setQuery(item.title);
	}, []);

	const handleOpenInGoogleMaps = useCallback(() => {
		if (!selectedCoord) return;
		const url = `https://www.google.com/maps/search/?api=1&query=${selectedCoord.latitude},${selectedCoord.longitude}`;
		Linking.openURL(url).catch(() => {});
	}, [selectedCoord]);



	const handleConfirm = useCallback(() => {
		if (!selectedCoord || !selectedAddress) {
			onClose();
			return;
		}
		onSelect({ address: selectedAddress, latitude: selectedCoord.latitude, longitude: selectedCoord.longitude });
	}, [onSelect, onClose, selectedCoord, selectedAddress]);

	// Debug logging for render conditions
	console.log('🎨 MapPicker render - State:', {
		queryLength: query.trim().length,
		isSearching,
		suggestionsCount: suggestions.length,
		shouldShowResults: query.trim().length >= 2 && !isSearching
	});

	return (
		<Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
			<Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
				<TouchableOpacity
					style={StyleSheet.absoluteFill}
					activeOpacity={1}
					onPress={onClose}
				/>
				<Animated.View
					style={[
						styles.sheet,
						{
							transform: [{ translateY: slideAnim }],
						},
					]}
				>
					{/* Handle bar */}
					<View style={styles.handleBar} />

					{/* Header */}
					<View style={styles.header}>
						<View style={styles.headerLeft}>
							<View style={styles.iconCircle}>
								<FontAwesome5 name="map-marker-alt" size={18} color="#ef4444" />
							</View>
							<Text style={styles.title}>Pick Location</Text>
						</View>
						<TouchableOpacity onPress={onClose} style={styles.closeBtn}>
							<FontAwesome5 name="times" size={20} color="#71717a" />
						</TouchableOpacity>
					</View>

					{/* Search Bar */}
					<View style={styles.searchContainer}>
							<View style={styles.searchRow}>
								<FontAwesome5 name="search" size={16} color="#71717a" />
								<TextInput
									placeholder="Search for a place..."
									placeholderTextColor="#71717a"
									style={styles.searchInput}
									value={query}
									onChangeText={setQuery}
									autoCorrect={false}
									autoCapitalize="none"
								/>
								{isSearching ? (
									<ActivityIndicator size="small" color="#3b82f6" />
								) : query.length > 0 ? (
									<TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
										<FontAwesome5 name="times-circle" size={16} color="#71717a" />
									</TouchableOpacity>
								) : null}
							</View>
						</View>

						{/* Error Message */}
						{searchError && (
							<View style={styles.errorContainer}>
								<FontAwesome5 name="exclamation-circle" size={14} color="#ffffff" />
								<Text style={styles.errorText}>{searchError}</Text>
							</View>
						)}

						{/* Search Results or Empty State */}
						{query.trim().length >= 2 && !isSearching && (
							<View style={styles.resultsContainer}>
								{suggestions.length > 0 ? (
									<>
										<View style={styles.resultsHeader}>
											<Text style={styles.resultsTitle}>Search Results</Text>
											<Text style={styles.resultsCount}>{suggestions.length} found</Text>
										</View>
										<FlatList
											data={suggestions}
											keyExtractor={(item) => item.id}
											renderItem={({ item }) => {
												const isSelected = selectedCoord?.latitude === item.latitude && selectedCoord?.longitude === item.longitude;
												return (
													<TouchableOpacity
														style={[styles.resultItem, isSelected && styles.resultItemSelected]}
														onPress={() => handlePickSuggestion(item)}
														activeOpacity={0.7}
													>
														<View style={styles.resultIconContainer}>
															<FontAwesome5
																name={isSelected ? "check-circle" : "map-marker-alt"}
																size={18}
																color={isSelected ? "#22c55e" : "#ef4444"}
															/>
														</View>
														<View style={styles.resultContent}>
															<Text style={[styles.resultTitle, isSelected && styles.resultTitleSelected]}>
																{item.title}
															</Text>
															{!!item.subtitle && (
																<Text style={styles.resultSubtitle} numberOfLines={1}>
																	{item.subtitle}
																</Text>
															)}
															<Text style={styles.resultCoords}>
																{item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
															</Text>
														</View>
														{isSelected && (
															<View style={styles.selectedBadge}>
																<Text style={styles.selectedBadgeText}>Selected</Text>
															</View>
														)}
													</TouchableOpacity>
												);
											}}
											style={styles.resultsList}
											contentContainerStyle={styles.resultsListContent}
											keyboardShouldPersistTaps="handled"
											showsVerticalScrollIndicator={false}
										/>
									</>
								) : (
									<View style={styles.emptyState}>
										<FontAwesome5 name="search-location" size={32} color="#3f3f46" />
										<Text style={styles.emptyStateTitle}>No locations found</Text>
										<Text style={styles.emptyStateText}>
											Try searching for a city, address, or landmark
										</Text>
									</View>
								)}
							</View>
						)}

						{/* Search Hint */}
						{query.trim().length === 0 && !selectedAddress && (
							<View style={styles.hintContainer}>
								<FontAwesome5 name="info-circle" size={16} color="#71717a" />
								<Text style={styles.hintText}>Type to search for a location</Text>
							</View>
						)}

					{/* Selected Location Footer */}
					{selectedAddress && selectedCoord && (
						<View style={styles.selectedLocationCard}>
							<View style={styles.selectedLocationHeader}>
								<FontAwesome5 name="map-pin" size={14} color="#3b82f6" />
								<Text style={styles.selectedLocationLabel}>Selected Location</Text>
							</View>
							<Text style={styles.selectedLocationText} numberOfLines={2}>
								{selectedAddress}
							</Text>
							<TouchableOpacity
								style={styles.openMapsButton}
								onPress={handleOpenInGoogleMaps}
								activeOpacity={0.7}
							>
								<FontAwesome5 name="external-link-alt" size={12} color="#3b82f6" />
								<Text style={styles.openMapsText}>Open in Google Maps</Text>
							</TouchableOpacity>
						</View>
					)}

					{/* Action Buttons - Fixed at Bottom */}
					<View style={styles.footer}>
						<TouchableOpacity
							style={[styles.confirmBtn, !(selectedCoord && selectedAddress) && styles.confirmBtnDisabled]}
							onPress={handleConfirm}
							disabled={!(selectedCoord && selectedAddress)}
							activeOpacity={0.8}
						>
							<FontAwesome5 name="check" size={16} color="#ffffff" />
							<Text style={styles.confirmText}>Confirm Location</Text>
						</TouchableOpacity>
					</View>
				</Animated.View>
			</Animated.View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: 'rgba(0, 0, 0, 0.7)',
		justifyContent: 'flex-end',
	},
	sheet: {
		backgroundColor: '#18181b',
		height: '90%',
		borderTopLeftRadius: 24,
		borderTopRightRadius: 24,
		paddingBottom: Platform.OS === 'ios' ? 34 : 20,
		display: 'flex',
		flexDirection: 'column',
	},
	contentContainer: {
		flex: 1,
		flexDirection: 'column',
	},
	handleBar: {
		width: 40,
		height: 4,
		backgroundColor: '#3f3f46',
		borderRadius: 2,
		alignSelf: 'center',
		marginTop: 12,
		marginBottom: 8,
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingVertical: 16,
		borderBottomWidth: 1,
		borderBottomColor: '#27272a',
	},
	headerLeft: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
	},
	iconCircle: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: '#ef444420',
		alignItems: 'center',
		justifyContent: 'center',
	},
	title: {
		color: '#ffffff',
		fontSize: 18,
		fontWeight: '700',
	},
	closeBtn: {
		padding: 8,
	},
	searchContainer: {
		paddingHorizontal: 20,
		paddingVertical: 16,
	},
	searchRow: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#27272a',
		paddingHorizontal: 16,
		paddingVertical: 14,
		borderRadius: 16,
		gap: 12,
		borderWidth: 1,
		borderColor: '#3f3f46',
	},
	searchInput: {
		flex: 1,
		color: '#ffffff',
		fontSize: 15,
	},
	errorContainer: {
		marginHorizontal: 20,
		marginBottom: 12,
		padding: 14,
		backgroundColor: '#ef444420',
		borderRadius: 12,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		borderWidth: 1,
		borderColor: '#ef4444',
	},
	errorText: {
		color: '#ef4444',
		fontSize: 13,
		fontWeight: '600',
		flex: 1,
	},
	resultsContainer: {
		paddingHorizontal: 20,
		flex: 1,
		minHeight: 200,
	},
	resultsHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	resultsTitle: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	resultsCount: {
		color: '#71717a',
		fontSize: 12,
		fontWeight: '600',
	},
	resultsList: {
		flex: 1,
		height: '100%',
	},
	resultsListContent: {
		paddingBottom: 16,
	},
	resultItem: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		padding: 14,
		backgroundColor: '#27272a',
		borderRadius: 12,
		marginBottom: 8,
		gap: 12,
		borderWidth: 1,
		borderColor: '#3f3f46',
	},
	resultItemSelected: {
		backgroundColor: '#22c55e10',
		borderColor: '#22c55e',
	},
	resultIconContainer: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: '#3f3f46',
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 2,
	},
	resultContent: {
		flex: 1,
		gap: 4,
	},
	resultTitle: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '600',
		lineHeight: 20,
	},
	resultTitleSelected: {
		color: '#22c55e',
	},
	resultSubtitle: {
		color: '#9ca3af',
		fontSize: 13,
		lineHeight: 18,
	},
	resultCoords: {
		color: '#71717a',
		fontSize: 11,
		fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
		marginTop: 2,
	},
	selectedBadge: {
		backgroundColor: '#22c55e',
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 12,
		alignSelf: 'flex-start',
	},
	selectedBadgeText: {
		color: '#ffffff',
		fontSize: 11,
		fontWeight: '700',
		textTransform: 'uppercase',
	},
	selectedLocationCard: {
		marginHorizontal: 20,
		marginTop: 8,
		marginBottom: 8,
		padding: 16,
		backgroundColor: '#3b82f620',
		borderRadius: 16,
		borderWidth: 1,
		borderColor: '#3b82f6',
		gap: 8,
	},
	selectedLocationHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	selectedLocationLabel: {
		color: '#3b82f6',
		fontSize: 12,
		fontWeight: '700',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
	},
	selectedLocationText: {
		color: '#ffffff',
		fontSize: 14,
		lineHeight: 20,
		fontWeight: '500',
	},
	openMapsButton: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		alignSelf: 'flex-start',
		marginTop: 4,
	},
	openMapsText: {
		color: '#3b82f6',
		fontSize: 12,
		fontWeight: '600',
	},
	footer: {
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 8,
	},
	confirmBtn: {
		backgroundColor: '#3b82f6',
		borderRadius: 16,
		padding: 18,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 10,
		shadowColor: '#3b82f6',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.3,
		shadowRadius: 8,
		elevation: 4,
	},
	confirmBtnDisabled: {
		backgroundColor: '#3f3f46',
		opacity: 0.6,
		shadowOpacity: 0,
	},
	confirmText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: '700',
	},
});

export default MapPicker;


