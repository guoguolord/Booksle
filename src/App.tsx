import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Search,
  QrCode,
  Plus,
  Grid,
  List as ListIcon,
  Trash2,
  Edit,
  Calendar,
  MapPin,
  Home as HomeIcon,
  Bookmark,
  User,
  Share2,
  X,
  Check,
  PlusCircle,
  MoreHorizontal,
  ChevronRight,
  Book,
  Sparkles,
  ExternalLink,
  Tag,
  Sun,
  Moon,
  Camera,
  ScanLine,
  Loader2,
  Eye,
  EyeOff,
  Key,
  ServerCog,
  Copy,
  Save,
  Filter,
  ChevronUp
} from 'lucide-react';
import {
  Book as BookType,
  WishlistBook,
  StorageLocation,
  COVERS,
  INITIAL_BOOKS,
  INITIAL_WISHLIST,
  INITIAL_LOCATIONS,
  CATEGORIES,
  PLATFORMS
} from './types';
import LoginScreen, { BooksleUser } from './LoginScreen';
import { lookupBookByAI, DEEPSEEK_PRESET, AiConfig, recognizeBookTitleFromImage } from './api/deepseek';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { BarcodeScanner as CapBarcode, BarcodeFormat } from '@capacitor-mlkit/barcode-scanning';
import { normalizeImageOrientation, toDataUrl } from './utils/image';

export default function App() {
  // Store synchronizations
  const [books, setBooks] = useState<BookType[]>(() => {
    const saved = localStorage.getItem('booknest_books');
    return saved ? JSON.parse(saved) : INITIAL_BOOKS;
  });

  const [wishlist, setWishlist] = useState<WishlistBook[]>(() => {
    const saved = localStorage.getItem('booknest_wishlist');
    return saved ? JSON.parse(saved) : INITIAL_WISHLIST;
  });

  const [locations, setLocations] = useState<StorageLocation[]>(() => {
    const saved = localStorage.getItem('booknest_locations');
    return saved ? JSON.parse(saved) : INITIAL_LOCATIONS;
  });

  // Current logged-in user (mock auth, persisted locally)
  const [user, setUser] = useState<BooksleUser | null>(() => {
    const saved = localStorage.getItem('booksle_user');
    return saved ? JSON.parse(saved) : null;
  });

  // System theme: 'dark' (default, current look) or 'light' (cream)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('booksle_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // UI state managers
  const [activeTab, setActiveTab] = useState<'home' | 'add' | 'wishlist' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'reading' | 'read'>('all');
  const [gridMode, setGridMode] = useState<'grid' | 'list'>('grid');
  const [selectedBookIdForEdit, setSelectedBookIdForEdit] = useState<string | null>(null);
  const [showLocationPanel, setShowLocationPanel] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const [coverRecognitionLoading, setCoverRecognitionLoading] = useState(false);

  // AI model configuration (user-provided, persisted to localStorage)
  const [aiConfig, setAiConfig] = useState<AiConfig>(() => {
    const saved = localStorage.getItem('booksle_ai_config');
    if (saved) {
      try {
        return { ...DEEPSEEK_PRESET, ...JSON.parse(saved) } as AiConfig;
      } catch {
        return DEEPSEEK_PRESET;
      }
    }
    return DEEPSEEK_PRESET;
  });

  // Dialogs & Modals
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState<{ bookTitle: string } | null>(null);
  const [showCameraPicker, setShowCameraPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Home filters
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Form State for Adding/Editing Book
  const [formTitle, setFormTitle] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formPublisher, setFormPublisher] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formCategory, setFormCategory] = useState('文学');
  const [formLocations, setFormLocations] = useState<string[]>(['芜湖']);
  const [formStatus, setFormStatus] = useState<'unread' | 'reading' | 'read'>('unread');
  const [formProgress, setFormProgress] = useState(0);
  const [formPurchaseDate, setFormPurchaseDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [formPurchasePlatform, setFormPurchasePlatform] = useState('京东 (JD.com)');
  const [formCoverImage, setFormCoverImage] = useState(COVERS.orderOfTime);
  const [formTags, setFormTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Location adding form
  const [newLocName, setNewLocName] = useState('');
  const [newLocIcon, setNewLocIcon] = useState<'home_pin' | 'apartment' | 'school' | 'book_drawer' | 'location_on'>('home_pin');

  // Wishlist input
  const [wishlistSearch, setWishlistSearch] = useState('');
  const [selectedWishlistBookId, setSelectedWishlistBookId] = useState<string | null>(null);

  // AI config form (working draft — Save writes to aiConfig + localStorage)
  const [aiConfigDraft, setAiConfigDraft] = useState<AiConfig>(aiConfig);
  const [aiProviderPreset, setAiProviderPreset] = useState<'deepseek' | 'custom'>(() => {
    const saved = localStorage.getItem('booksle_ai_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed?.baseURL === DEEPSEEK_PRESET.baseURL) return 'deepseek';
      } catch { /* ignore */ }
    }
    return 'custom';
  });
  const [aiKeyVisible, setAiKeyVisible] = useState(false);

  // Synchronize storage on change
  useEffect(() => {
    localStorage.setItem('booknest_books', JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem('booknest_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('booknest_locations', JSON.stringify(locations));
  }, [locations]);

  useEffect(() => {
    if (user) localStorage.setItem('booksle_user', JSON.stringify(user));
    else localStorage.removeItem('booksle_user');
  }, [user]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('booksle_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('booksle_ai_config', JSON.stringify(aiConfig));
  }, [aiConfig]);

  // Toast auto-dismisser
  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Preset covers gallery to choose from
  const coverPresetOptions = [
    { label: '深色金叶 (walden)', url: COVERS.walden },
    { label: '植物素雅 (meditations)', url: COVERS.meditations },
    { label: '书脊木纹 (sapiens)', url: COVERS.sapiens },
    { label: '阳光书房 (beingAndTime)', url: COVERS.beingAndTime },
    { label: '同心年轮 (stranger)', url: COVERS.stranger },
    { label: '古典斑驳 (orderOfTime)', url: COVERS.orderOfTime },
    { label: '简约叶饰 (giftOfTime)', url: COVERS.giftOfTime },
    { label: '阅读典藏 (powerOfReading)', url: COVERS.powerOfReading },
    { label: '绿金典藏 (zenMotorcycle)', url: COVERS.zenMotorcycle },
    { label: '金秋叶饰 (waldenWithLeaves)', url: COVERS.waldenWithLeaves },
    { label: '古典书阁 (libraryDeco)', url: COVERS.libraryDeco },
  ];

  // Calculated stats: how many books in each location
  const locationBookCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    locations.forEach(loc => {
      counts[loc.name] = 0;
    });
    books.forEach(bk => {
      bk.locations.forEach(locName => {
        if (locName in counts) {
          counts[locName]++;
        } else {
          counts[locName] = 1;
        }
      });
    });
    return counts;
  }, [books, locations]);

  // Handle Edit Mode initiation
  const handleEditBook = (book: BookType) => {
    setSelectedBookIdForEdit(book.id);
    setFormTitle(book.title);
    setFormAuthor(book.author);
    setFormPublisher(book.publisher || '');
    setFormSummary(book.summary || '');
    setFormCategory(book.category);
    setFormLocations(book.locations);
    setFormStatus(book.status);
    setFormProgress(book.progress || 0);
    setFormPurchaseDate(book.purchaseDate || new Date().toISOString().split('T')[0]);
    setFormPurchasePlatform(book.purchasePlatform || '京东 (JD.com)');
    setFormCoverImage(book.coverImage);
    setFormTags(book.tags);
    setActiveTab('add');
  };

  // Reset Add form info
  const resetForm = () => {
    setSelectedBookIdForEdit(null);
    setFormTitle('');
    setFormAuthor('');
    setFormPublisher('');
    setFormSummary('');
    setFormCategory('文学');
    setFormLocations(['芜湖']);
    setFormStatus('unread');
    setFormProgress(0);
    setFormPurchaseDate(new Date().toISOString().split('T')[0]);
    setFormPurchasePlatform('京东 (JD.com)');
    setFormCoverImage(COVERS.orderOfTime);
    setFormTags([]);
    setTagInput('');
  };

  // Add tag to form
  const handleAddTag = () => {
    const clean = tagInput.trim();
    if (clean && !formTags.includes(clean)) {
      setFormTags([...formTags, clean]);
      setTagInput('');
    }
  };

  // Remove tag from form
  const handleRemoveTag = (indexToRemove: number) => {
    setFormTags(formTags.filter((_, idx) => idx !== indexToRemove));
  };

  // Save Book (Create or Update)
  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      triggerToast('请输入图书名称哦', 'error');
      return;
    }
    if (!formAuthor.trim()) {
      triggerToast('请输入原作者姓名哦', 'error');
      return;
    }

    const modifiedBook: BookType = {
      id: selectedBookIdForEdit || `book-${Date.now()}`,
      title: formTitle,
      author: formAuthor,
      publisher: formPublisher,
      summary: formSummary,
      category: formCategory,
      locations: formLocations,
      status: formStatus,
      progress: formStatus === 'reading' ? Number(formProgress) : formStatus === 'read' ? 100 : 0,
      purchaseDate: formPurchaseDate,
      purchasePlatform: formPurchasePlatform,
      coverImage: formCoverImage,
      tags: formTags
    };

    if (selectedBookIdForEdit) {
      // Edit mode
      setBooks(books.map(b => b.id === selectedBookIdForEdit ? modifiedBook : b));
      triggerToast(`《${formTitle}》信息更新成功`, 'success');
    } else {
      // New book
      setBooks([modifiedBook, ...books]);
      triggerToast(`《${formTitle}》成功录入至我的图书馆`, 'success');
    }

    // Clean up
    resetForm();
    setActiveTab('home');
  };

  // Delete Book
  const handleDeleteBook = (id: string, title: string) => {
    if (confirm(`确定要移除《${title}》的馆藏记录吗？此操作无法撤销。`)) {
      setBooks(books.filter(b => b.id !== id));
      triggerToast(`《${title}》已从馆藏移除`, 'info');
      if (activeTab === 'add' && selectedBookIdForEdit === id) {
        resetForm();
        setActiveTab('home');
      }
    }
  };

  // Fast Simulation for Scan QR Code / ISBN
  const handleSimulatedScan = (type: 'order' | 'zen' | 'random') => {
    setShowQrModal(false);
    setActiveTab('add');
    resetForm();
    
    if (type === 'order') {
      setFormTitle('时间的秩序');
      setFormAuthor('卡洛·罗韦利');
      setFormPublisher('湖南科学技术出版社');
      setFormSummary('在这本书中，物理学家卡洛·罗韦利以诗意而深刻的语言，带我们领略了时间的本质。从热力学第二定律到量子重力，他揭示了我们所感知的时间流动或许只是一种宏观尺度上的幻觉。时间没有唯一的过去，也没有绝对的现在。这不仅仅是一本科学科普书，更是一部关于生命、记忆与死亡的诗意冥想。');
      setFormCategory('科普');
      setFormLocations(['芜湖']);
      setFormStatus('unread');
      setFormCoverImage(COVERS.orderOfTime);
      setFormTags(['物理学', '科普', '人文科学']);
      triggerToast('ISBN扫描成功！已自动填充《时间的秩序》详情', 'success');
    } else if (type === 'zen') {
      setFormTitle('禅与摩托车维修艺术');
      setFormAuthor('罗伯特·M.波西格');
      setFormPublisher('重庆出版社');
      setFormSummary('一段跨越美国大陆的旅程，一次对生命真理的终极哲学探究。用摩托车维修的技艺象征理性与感性、古典与浪漫的完美融合。');
      setFormCategory('哲学');
      setFormLocations(['南京']);
      setFormStatus('reading');
      setFormProgress(25);
      setFormCoverImage(COVERS.zenMotorcycle);
      setFormTags(['哲学', '心智旅程', '自传']);
      triggerToast('ISBN扫描成功！已自动填充《禅与摩托车维修艺术》详情', 'success');
    } else {
      setFormTitle('自私的基因');
      setFormAuthor('理查德·道金斯');
      setFormPublisher('吉林人民出版社');
      setFormSummary('世界上最杰出的科普作品之一，道金斯以精湛深刻的见解阐述了自然选择是以基因为核心而非生物体，深刻改写了生命进化的定义。');
      setFormCategory('科普');
      setFormLocations(['芜湖']);
      setFormStatus('unread');
      setFormCoverImage(COVERS.beingAndTime);
      setFormTags(['进化论', '生物学', '自然']);
      triggerToast('扫描随机书码成功！已生成《自私的基因》', 'success');
    }
  };

  // AI 智能填充：根据当前书名调用配置好的模型自动补全作者/出版社/概要/分类
  const handleAiFill = async () => {
    const title = formTitle.trim();
    if (!title) {
      triggerToast('请先输入书名', 'error');
      return;
    }
    setAiLoading(true);
    try {
      const result = await lookupBookByAI(aiConfig, title);
      setFormAuthor(result.author);
      setFormPublisher(result.publisher);
      setFormSummary(result.summary);
      if (CATEGORIES.includes(result.category)) setFormCategory(result.category);
      triggerToast(`AI 已根据《${title}》自动填充`, 'success');
    } catch (err: any) {
      triggerToast(err?.message ?? 'AI 填充失败', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  // 拍/选封面：调起自定义中文选择器，再按需调用相机或相册
  const handleCameraCapture = async (source: 'camera' | 'photos') => {
    setShowCameraPicker(false);
    try {
      const photo = await CapCamera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        allowEditing: false,
        correctOrientation: true
      });
      if (photo.dataUrl) {
        const normalizedDataUrl = await normalizeImageOrientation(photo.dataUrl, photo.exif);
        setFormCoverImage(normalizedDataUrl);
        triggerToast('封面已更新', 'success');
      }
    } catch (err: any) {
      const msg = String(err?.message ?? '');
      if (msg.includes('User cancelled') || msg.includes('canceled') || msg.includes('No image')) return;
      triggerToast(`获取图片失败：${msg || '未知错误'}`, 'error');
    }
  };

  const handlePickCover = () => {
    setShowCameraPicker(true);
  };

  const handleRecognizeTitleFromCover = async () => {
    if (!formCoverImage?.trim()) {
      triggerToast('请先拍摄或选择一张封面图片', 'error');
      return;
    }

    setCoverRecognitionLoading(true);
    try {
      const imageDataUrl = await toDataUrl(formCoverImage);
      const result = await recognizeBookTitleFromImage(aiConfig, imageDataUrl);
      if (!result.title) {
        triggerToast('未能识别出清晰书名，请换一张更清晰的封面照片', 'info');
        return;
      }
      setFormTitle(result.title);
      triggerToast(`已识别书名：${result.title}`, 'success');
    } catch (err: any) {
      triggerToast(err?.message ?? '识别书名失败', 'error');
    } finally {
      setCoverRecognitionLoading(false);
    }
  };

  // 真实扫码：扫 ISBN 条码，自动填入并尝试 AI 填充
  const handleRealScan = async () => {
    setScanBusy(true);
    try {
      const perm = await CapBarcode.requestPermissions();
      if (perm.camera !== 'granted') {
        triggerToast('需要相机权限才能扫码', 'error');
        return;
      }
      setShowQrModal(false);
      // 标记本次扫描为 ISBN 模式，让 startScan 的格式偏向 EAN 系列
      const rawResult = await CapBarcode.startScan({
        formats: [BarcodeFormat.Ean13, BarcodeFormat.Ean8, BarcodeFormat.UpcA, BarcodeFormat.UpcE]
      });
      // The plugin's TS types declare startScan as void, but at runtime it resolves
      // to { barcodes: Array<{ rawValue: string; format: BarcodeFormat }> }.
      const result = rawResult as unknown as {
        barcodes?: Array<{ rawValue?: string; format?: BarcodeFormat }>;
      };
      if (!result?.barcodes?.length) {
        triggerToast('未识别到条码', 'info');
        return;
      }
      const isbn = result.barcodes[0].rawValue?.trim();
      if (!isbn) {
        triggerToast('条码内容为空', 'info');
        return;
      }
      setFormTitle(isbn);
      triggerToast(`已扫到 ISBN：${isbn}，正在尝试 AI 填充...`, 'info');
      setAiLoading(true);
      try {
        const info = await lookupBookByAI(aiConfig, isbn, isbn);
        if (info.author && info.author !== '未知作者') {
          setFormAuthor(info.author);
          setFormPublisher(info.publisher);
          setFormSummary(info.summary);
          if (CATEGORIES.includes(info.category)) setFormCategory(info.category);
          if (info.summary && !info.summary.includes('暂无简介')) {
            triggerToast(`AI 已根据 ISBN 自动填充《${isbn}》`, 'success');
          } else {
            triggerToast('已填入 ISBN，建议补充书名以获得更准确的概要', 'info');
          }
        } else {
          triggerToast('已填入 ISBN，建议补充书名后再次 AI 填充', 'info');
        }
      } catch (err: any) {
        triggerToast(err?.message ?? 'AI 填充失败', 'error');
      } finally {
        setAiLoading(false);
      }
    } catch (err: any) {
      const msg = String(err?.message ?? '');
      if (msg.includes('canceled') || msg.includes('cancelled') || msg.includes('User cancelled')) return;
      triggerToast(`扫码失败：${msg || '未知错误'}`, 'error');
    } finally {
      setScanBusy(false);
    }
  };

  // Add item to Wishlist (想读清单)
  const handleAddWishlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishlistSearch.trim()) {
      triggerToast('请输入想添加的书名或作者！', 'error');
      return;
    }

    const newWish: WishlistBook = {
      id: `wish-${Date.now()}`,
      title: wishlistSearch,
      author: '待补充作者',
      publisher: '未指定出版社',
      description: '输入灵感来源，在尘世书海中静候开启读本。',
      wishDate: new Date().toISOString().split('T')[0],
      coverImage: COVERS.waldenWithLeaves // Default elegant cover
    };

    setWishlist([newWish, ...wishlist]);
    triggerToast(`《${wishlistSearch}》成功增订至想读清单`, 'success');
    setWishlistSearch('');
  };

  // Promote Wishlist book to Shelf (Move to Bookshelf / "移入书架")
  const handlePromoteWishlistToShelf = (wishBook: WishlistBook) => {
    setSelectedBookIdForEdit(null);
    setFormTitle(wishBook.title);
    setFormAuthor(wishBook.author === '待补充作者' ? '' : wishBook.author);
    setFormPublisher(wishBook.publisher || '');
    setFormSummary(wishBook.description || '');
    setFormStatus('reading');
    setFormProgress(0);
    setFormCoverImage(wishBook.coverImage);
    setFormTags(['想读移入']);
    
    // Shift tab to entry with preset fields
    setActiveTab('add');
    triggerToast(`配置预填充！请完善《${wishBook.title}》的购入及藏书地点以保存到书架`, 'info');
    
    // Remove from wishlist
    setWishlist(wishlist.filter(w => w.id !== wishBook.id));
  };

  // Delete from Wishlist
  const handleDeleteWishlist = (id: string, name: string) => {
    setWishlist(wishlist.filter(w => w.id !== id));
    triggerToast(`《${name}》已从想读清单中剔除`, 'info');
  };

  // Toggle dynamic locations
  const handleToggleLocationInForm = (locName: string) => {
    if (formLocations.includes(locName)) {
      if (formLocations.length > 1) {
        setFormLocations(formLocations.filter(l => l !== locName));
      } else {
        triggerToast('图书至少需要归属于一个藏书地点', 'info');
      }
    } else {
      setFormLocations([...formLocations, locName]);
    }
  };

  // Add brand new Storage Location
  const handleCreateLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLocName.trim();
    if (!clean) {
      triggerToast('请输入存放地点的名称', 'error');
      return;
    }
    if (locations.find(l => l.name === clean)) {
      triggerToast('存放地点名称已存在，请换一个名称哦', 'error');
      return;
    }

    const newLoc: StorageLocation = {
      id: `loc-${Date.now()}`,
      name: clean,
      icon: newLocIcon,
      bookCount: 0
    };

    setLocations([...locations, newLoc]);
    setShowLocationModal(false);
    setNewLocName('');
    triggerToast(`存储据点「${clean}」创建成功`, 'success');
  };

  // Remove Storage Location
  const handleDeleteLocation = (id: string, name: string) => {
    if (name === '芜湖' || name === '南京') {
      triggerToast('系统核心位置「芜湖」和「南京」不能被删除', 'error');
      return;
    }

    const count = locationBookCounts[name] || 0;
    if (count > 0) {
      if (!confirm(`地点「${name}」中目前存有 ${count} 本书。删除后，这些书将移除此存放归属。确定要强制删除吗？`)) {
        return;
      }
      // Re-assign books in that location to only keep others or default to 芜湖 if empty
      setBooks(books.map(bk => {
        const filtered = bk.locations.filter(l => l !== name);
        return {
          ...bk,
          locations: filtered.length > 0 ? filtered : ['芜湖']
        };
      }));
    } else {
      if (!confirm(`确定要移除据点「${name}」吗？`)) {
        return;
      }
    }

    setLocations(locations.filter(l => l.id !== id));
    triggerToast(`「${name}」地点已成功销毁`, 'info');
  };

  // Apply a provider preset to the working draft (does NOT save yet)
  const applyProviderPreset = (preset: 'deepseek' | 'custom') => {
    setAiProviderPreset(preset);
    if (preset === 'deepseek') {
      setAiConfigDraft({
        baseURL: DEEPSEEK_PRESET.baseURL,
        apiKey: aiConfigDraft.apiKey,
        model: DEEPSEEK_PRESET.model
      });
    }
  };

  // Save the AI config (baseURL/model/apiKey) to localStorage
  const handleSaveAiConfig = () => {
    const clean: AiConfig = {
      baseURL: aiConfigDraft.baseURL.trim().replace(/\/+$/, ''),
      apiKey: aiConfigDraft.apiKey.trim(),
      model: aiConfigDraft.model.trim()
    };
    if (!clean.apiKey) {
      triggerToast('API Key 不能为空，请填入后再保存。', 'error');
      return;
    }
    if (!clean.baseURL) {
      triggerToast('服务地址 (Base URL) 不能为空。', 'error');
      return;
    }
    if (!clean.model) {
      triggerToast('模型名称不能为空。', 'error');
      return;
    }
    setAiConfig(clean);
    setAiConfigDraft(clean);
    setAiKeyVisible(false);
    triggerToast('AI 模型配置已保存', 'success');
  };

  // Copy the saved API key to clipboard (does not reveal it on screen)
  const handleCopyApiKey = async () => {
    const key = aiConfig.apiKey;
    if (!key) {
      triggerToast('尚未配置 API Key', 'info');
      return;
    }
    try {
      await navigator.clipboard.writeText(key);
      triggerToast('API Key 已复制到剪贴板', 'success');
    } catch {
      triggerToast('复制失败，请重试', 'error');
    }
  };

  // Filter book collection page
  const filteredBooks = useMemo(() => {
    let result = books;
    if (statusFilter !== 'all') {
      result = result.filter(b => b.status === statusFilter);
    }
    if (locationFilter !== 'all') {
      result = result.filter(b => b.locations.includes(locationFilter));
    }
    if (categoryFilter !== 'all') {
      result = result.filter(b => b.category === categoryFilter);
    }
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(b =>
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      (b.publisher && b.publisher.toLowerCase().includes(q)) ||
      b.tags.some(t => t.toLowerCase().includes(q)) ||
      b.category.toLowerCase().includes(q)
    );
  }, [books, searchQuery, statusFilter, locationFilter, categoryFilter]);

  // Split currently reading books
  const currentlyReadingBooks = useMemo(() => {
    return books.filter(b => b.status === 'reading');
  }, [books]);

  // Not logged in → show login screen
  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const handleLogout = () => {
    if (confirm('确定要退出登录吗？本地馆藏数据不会被清除。')) {
      setUser(null);
    }
  };

  return (
    <div id="phone-app-frame" className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-background font-sans selection:bg-primary-fixed selection:text-on-primary-fixed leading-relaxed transition-all pb-28 relative border-x border-outline-variant/20 shadow-[0_0_50px_rgba(0,0,0,0.8)] text-on-surface">
      
      {/* Scroll-Aware Sticky Header */}
      <header className="bg-header-bg backdrop-blur-md sticky top-0 z-40 transition-shadow duration-300 border-b border-surface-container-high px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 select-none cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-inner">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold text-primary tracking-tight">Booksle</h1>
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-secondary">书屿 · 个人图书馆</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                resetForm();
                setActiveTab('add');
              }}
              className="p-2 sm:px-4 sm:py-2.5 rounded-full bg-primary-container text-primary hover:bg-primary hover:text-on-primary transition-all duration-300 flex items-center gap-2 text-sm font-semibold shadow-sm active:scale-95"
              title="录入图书"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">录入图书</span>
            </button>
            <button
              onClick={() => setShowQrModal(true)}
              className="p-2.5 rounded-full bg-surface-container-high hover:bg-primary/10 text-on-surface-variant transition-colors duration-200 shadow-sm active:scale-95 flex items-center justify-center"
              title="虚拟扫描书码"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Arena */}
      <main className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 animate-fadeIn">
        
        {/* TAB 1: Library Dashboard */}
        {activeTab === 'home' && (
          <div className="space-y-8 animate-fadeIn duration-500">
            
            {/* Elegant Search and Filters */}
            <section className="relative space-y-4">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-outline transition-colors group-focus-within:text-primary" />
                <input
                  type="text"
                  placeholder="搜索书名、作者、徽标、学科分类..."
                  className="w-full pl-12 pr-10 py-3.5 bg-surface-container-low border border-outline-variant/40 rounded-2xl focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 text-body-lg text-on-surface placeholder:text-on-surface-variant/40 transition-all shadow-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filter Action Bar */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setShowFilterPanel(true)}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface-variant hover:text-primary hover:bg-primary-container text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border border-outline-variant/20"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>高级筛选</span>
                  {(locationFilter !== 'all' || categoryFilter !== 'all') && (
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                  )}
                </button>

                {/* Active Filter Tags */}
                {locationFilter !== 'all' && (
                  <span className="px-2 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center gap-1 border border-primary/20">
                    <MapPin className="w-3 h-3" />
                    {locationFilter}
                    <button onClick={() => setLocationFilter('all')} className="hover:bg-primary/20 rounded-full p-0.5 ml-0.5">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {categoryFilter !== 'all' && (
                  <span className="px-2 py-1 rounded-full bg-secondary/10 text-secondary text-[10px] font-semibold flex items-center gap-1 border border-secondary/20">
                    <Tag className="w-3 h-3" />
                    {categoryFilter}
                    <button onClick={() => setCategoryFilter('all')} className="hover:bg-secondary/20 rounded-full p-0.5 ml-0.5">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                )}
                {(locationFilter !== 'all' || categoryFilter !== 'all') && (
                  <button
                    onClick={() => { setLocationFilter('all'); setCategoryFilter('all'); }}
                    className="text-[10px] text-on-surface-variant hover:text-primary font-semibold"
                  >
                    清除全部
                  </button>
                )}
              </div>

              {/* Reading Status Filter Segmented Controls */}
              <div id="status-filter-tabs" className="bg-surface-container p-1.5 rounded-xl border border-outline-variant/20 flex gap-1 shadow-sm">
                <button
                  id="filter-all"
                  onClick={() => setStatusFilter('all')}
                  className={`flex-1 py-2 px-1 text-xs font-semibold rounded-lg transition-all duration-300 flex flex-col items-center justify-center gap-1 relative ${
                    statusFilter === 'all'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-[0_2px_10px_rgba(245,158,11,0.1)]'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high border border-transparent'
                  }`}
                >
                  <span className="text-[11px] uppercase tracking-wider">全部</span>
                  <span className={`text-[10px] font-mono px-1.5 rounded-md ${statusFilter === 'all' ? 'bg-amber-500/20 text-amber-500' : 'bg-surface-container-high text-on-surface-variant/70'}`}>
                    {books.length}
                  </span>
                </button>
                
                <button
                  id="filter-unread"
                  onClick={() => setStatusFilter('unread')}
                  className={`flex-1 py-2 px-1 text-xs font-semibold rounded-lg transition-all duration-300 flex flex-col items-center justify-center gap-1 relative ${
                    statusFilter === 'unread'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-[0_2px_10px_rgba(245,158,11,0.1)]'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high border border-transparent'
                  }`}
                >
                  <span className="text-[11px] uppercase tracking-wider font-serif italic">未读</span>
                  <span className={`text-[10px] font-mono px-1.5 rounded-md ${statusFilter === 'unread' ? 'bg-amber-500/20 text-amber-500' : 'bg-surface-container-high text-on-surface-variant/70'}`}>
                    {books.filter(b => b.status === 'unread').length}
                  </span>
                </button>

                <button
                  id="filter-reading"
                  onClick={() => setStatusFilter('reading')}
                  className={`flex-1 py-2 px-1 text-xs font-semibold rounded-lg transition-all duration-300 flex flex-col items-center justify-center gap-1 relative ${
                    statusFilter === 'reading'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-[0_2px_10px_rgba(245,158,11,0.1)]'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high border border-transparent'
                  }`}
                >
                  <span className="text-[11px] uppercase tracking-wider font-serif italic">在读</span>
                  <span className={`text-[10px] font-mono px-1.5 rounded-md ${statusFilter === 'reading' ? 'bg-amber-500/20 text-amber-500' : 'bg-surface-container-high text-on-surface-variant/70'}`}>
                    {books.filter(b => b.status === 'reading').length}
                  </span>
                </button>

                <button
                  id="filter-read"
                  onClick={() => setStatusFilter('read')}
                  className={`flex-1 py-2 px-1 text-xs font-semibold rounded-lg transition-all duration-300 flex flex-col items-center justify-center gap-1 relative ${
                    statusFilter === 'read'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-[0_2px_10px_rgba(245,158,11,0.1)]'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high border border-transparent'
                  }`}
                >
                  <span className="text-[11px] uppercase tracking-wider font-serif italic">已读</span>
                  <span className={`text-[10px] font-mono px-1.5 rounded-md ${statusFilter === 'read' ? 'bg-amber-500/20 text-amber-500' : 'bg-surface-container-high text-on-surface-variant/70'}`}>
                    {books.filter(b => b.status === 'read').length}
                  </span>
                </button>
              </div>
            </section>

            {/* Section: Currently Reading (正在阅读) */}
            {!searchQuery && currentlyReadingBooks.length > 0 && (
              <section className="space-y-4">
                <div className="flex justify-between items-end">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-secondary rounded-full"></span>
                    <h2 className="font-serif text-lg font-bold text-primary sm:text-xl">正在阅读</h2>
                  </div>
                  <span className="text-xs text-on-surface-variant/60 font-semibold font-mono">
                    {currentlyReadingBooks.length} 本在读
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentlyReadingBooks.map(book => (
                    <div
                      key={book.id}
                      className="bg-surface-container-low rounded-2xl p-4 flex gap-4 book-card-shadow border border-outline-variant/10 hover:border-primary/20 transition-all duration-300 relative group cursor-pointer"
                      onClick={() => handleEditBook(book)}
                    >
                      {/* Book Thumbnail */}
                      <div className="w-20 h-28 flex-shrink-0 rounded-xl overflow-hidden shadow-md border border-outline-variant/20 relative">
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      
                      {/* Description & Progress */}
                      <div className="flex flex-col justify-between py-1 flex-grow">
                        <div>
                          <div className="flex justify-between items-start gap-1">
                            <h3 className="font-serif font-bold text-on-surface text-base sm:text-lg line-clamp-1 group-hover:text-primary transition-colors">
                              {book.title}
                            </h3>
                            <span className="text-[10px] px-2 py-0.5 bg-secondary-fixed text-on-secondary-fixed font-semibold rounded-full flex-shrink-0">
                              {book.category}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant/70 mt-0.5">
                            {book.author}
                          </p>
                          <p className="text-[11px] text-on-surface-variant/50 line-clamp-2 mt-1.5 leading-normal">
                            {book.summary || '无摘要信息'}
                          </p>
                        </div>

                        {/* Elegantly Styled Progress Indicator */}
                        <div className="w-full mt-2">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold text-secondary font-mono">已完成 {book.progress || 0}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                            <div
                              className="h-full bg-secondary rounded-full transition-all duration-500"
                              style={{ width: `${book.progress || 0}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Section: Full Repository Shelf (我的收藏) */}
            <section className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-primary rounded-full"></span>
                  <h2 className="font-serif text-lg font-bold text-primary sm:text-xl">
                    {searchQuery ? `检索结果 (${filteredBooks.length})` : '我的收藏'}
                  </h2>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="flex bg-surface-container-high p-1 rounded-lg">
                    <button
                      onClick={() => setGridMode('grid')}
                      className={`p-1.5 rounded-md transition-colors ${gridMode === 'grid' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                      title="网格视图"
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setGridMode('list')}
                      className={`p-1.5 rounded-md transition-colors ${gridMode === 'list' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                      title="列表视图"
                    >
                      <ListIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {filteredBooks.length === 0 ? (
                <div className="bg-surface-container-low rounded-2xl py-12 px-4 text-center border-2 border-dashed border-outline-variant/20">
                  <Book className="w-12 h-12 text-outline/50 mx-auto mb-3" />
                  <p className="text-base font-medium text-on-surface-variant">暂无检索匹配的藏书</p>
                  <p className="text-xs text-on-surface-variant/50 max-w-sm mx-auto mt-1">
                    您可以尝试精简搜索词，或点击上方「录入图书」以充实您的虚拟书巢。
                  </p>
                </div>
              ) : gridMode === 'grid' ? (
                /* Bento Matrix Style Grid Cover Shelf */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {filteredBooks.map((book) => (
                    <div
                      key={book.id}
                      className="group flex flex-col justify-between bg-surface-container-low/50 hover:bg-surface-container-low p-2.5 rounded-2xl border border-outline-variant/15 hover:border-primary/20 transition-all duration-300 cursor-pointer"
                      onClick={() => handleEditBook(book)}
                    >
                      <div className="space-y-2">
                        {/* Realistic Mock Soft Cover Wrapper */}
                        <div className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-surface-container-highest book-card-shadow relative active:scale-98 transition-all duration-200">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                          
                          {/* Reading Status Tag Pill overlay */}
                          <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                            {book.status === 'reading' && (
                              <span className="bg-secondary/90 backdrop-blur-sm text-on-secondary text-[9px] px-2 py-0.5 rounded-full font-bold">
                                在读 {book.progress}%
                              </span>
                            )}
                            {book.status === 'read' && (
                              <span className="bg-primary/95 backdrop-blur-sm text-on-primary text-[9px] px-2 py-0.5 rounded-full font-semibold">
                                已读
                              </span>
                            )}
                            {book.status === 'unread' && (
                              <span className="bg-outline-variant/90 backdrop-blur-sm text-on-surface-variant text-[9px] px-2 py-0.5 rounded-full font-semibold">
                                未读
                              </span>
                            )}
                          </div>

                          {/* Category Badge overlay on bottom */}
                          <div className="absolute bottom-2 left-2">
                            <span className="bg-black/40 backdrop-blur-sm text-white text-[9px] px-1.5 py-0.5 rounded-md font-semibold">
                              {book.category}
                            </span>
                          </div>
                        </div>

                        {/* Title metadata */}
                        <div className="px-1 py-1">
                          <h4 className="font-serif font-bold text-on-surface text-sm sm:text-base line-clamp-1 group-hover:text-primary transition-colors">
                            {book.title}
                          </h4>
                          <p className="text-xs text-on-surface-variant/75 mt-0.5 truncate">
                            {book.author}
                          </p>
                        </div>
                      </div>

                      {/* Micro Footer tags of location */}
                      <div className="px-1 pt-1.5 border-t border-surface-container-high flex flex-wrap gap-1 items-center justify-between">
                        <span className="text-[10px] text-outline flex items-center gap-0.5 font-medium">
                          <MapPin className="w-3 h-3 text-secondary" />
                          {book.locations.join(' · ')}
                        </span>
                        
                        {book.tags.length > 0 && (
                          <span className="text-[9px] bg-primary/5 text-primary px-1.5 py-0.5 rounded-full">
                            {book.tags[0]}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Compact Clean List Shelf */
                <div className="space-y-3">
                  {filteredBooks.map((book) => (
                    <div
                      key={book.id}
                      className="bg-surface-container-low rounded-2xl p-3 flex items-center justify-between book-card-shadow border border-outline-variant/15 hover:border-primary/20 hover:bg-surface-container-low/80 transition-all duration-300 cursor-pointer group"
                      onClick={() => handleEditBook(book)}
                    >
                      <div className="flex items-center gap-4 flex-grow min-w-0">
                        {/* Book Mini Cover */}
                        <div className="w-12 h-16 flex-shrink-0 bg-surface-container-highest rounded-lg overflow-hidden border border-outline-variant/20 shadow-sm">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Meta */}
                        <div className="min-w-0 flex-grow">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-serif font-bold text-on-surface text-base truncate group-hover:text-primary transition-colors">
                              {book.title}
                            </h4>
                            <span className="text-[10px] px-2 py-0.5 bg-surface-container-high rounded text-on-surface-variant/80">
                              {book.category}
                            </span>
                            {book.status === 'reading' && (
                              <span className="text-[9px] font-bold text-secondary font-mono bg-secondary-fixed px-2 py-0.5 rounded-full">
                                在读 {book.progress}%
                              </span>
                            )}
                          </div>
                          
                          <p className="text-xs text-on-surface-variant/70 mt-0.5">
                            {book.author} {book.publisher ? `· ${book.publisher}` : ''}
                          </p>

                          <div className="flex gap-2 items-center mt-1">
                            {book.tags.map(t => (
                              <span key={t} className="text-[9px] bg-surface-container-highest text-on-surface-variant px-1.5 py-0.5 rounded">
                                #{t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Right info actions */}
                      <div className="flex items-center gap-4 pl-3">
                        <div className="hidden sm:flex flex-col items-end text-xs text-outline font-semibold gap-1">
                          <span className="flex items-center gap-0.5 text-secondary">
                            <MapPin className="w-3.5 h-3.5" />
                            {book.locations.join(', ')}
                          </span>
                          <span className="font-mono text-[10px]">购于 {book.purchaseDate}</span>
                        </div>
                        <ChevronRight className="w-5 h-5 text-outline/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: Book Entry Intake ("图书录入" / Book Details / Edit) */}
        {activeTab === 'add' && (
          <div className="max-w-3xl mx-auto bg-surface-container-lowest rounded-3xl p-6 shadow-sm border border-outline-variant/15 animate-fadeIn">
            
            {/* Header with backward step */}
            <div className="flex justify-between items-center pb-4 mb-6 border-b border-surface-container-high">
              <button
                onClick={() => {
                  resetForm();
                  setActiveTab('home');
                }}
                className="flex items-center gap-1.5 text-sm font-bold text-on-surface-variant hover:text-primary transition-colors"
              >
                <X className="w-4 h-4" />
                <span>返回目录</span>
              </button>
              <h2 className="font-serif text-lg font-bold text-primary">
                {selectedBookIdForEdit ? '馆藏图书编辑' : '新书录入系统'}
              </h2>
              <div className="flex items-center gap-2">
                {selectedBookIdForEdit && (
                  <button
                    onClick={() => {
                      const book = books.find(b => b.id === selectedBookIdForEdit);
                      if (book) handleDeleteBook(book.id, book.title);
                    }}
                    className="p-1.5 text-error hover:bg-error-container/30 rounded-full transition-colors"
                    title="移除该书"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                {formTitle && (
                  <button
                    onClick={() => setShowShareModal({ bookTitle: formTitle })}
                    className="p-1.5 text-on-surface-variant hover:bg-surface-container-high rounded-full transition-colors"
                    title="流转分享"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Collapsible storage-location management (merged into Add tab) */}
            <div className="mb-6 bg-surface-container-low/50 rounded-2xl border border-outline-variant/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowLocationPanel(s => !s)}
                className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-surface-container-low transition-colors"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-primary">
                  <MapPin className="w-4 h-4 text-secondary" />
                  藏书据点管理
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-surface-container-high text-on-surface-variant">
                    {locations.length}
                  </span>
                </span>
                <ChevronRight className={`w-4 h-4 text-outline transition-transform ${showLocationPanel ? 'rotate-90' : ''}`} />
              </button>

              {showLocationPanel && (
                <div className="px-4 pb-4 pt-1 space-y-2 animate-fadeIn">
                  <p className="text-[11px] text-outline/80 leading-relaxed">
                    在此增删改藏书据点，下方表单中的「藏书据点」会同步更新。
                  </p>
                  <div className="space-y-2">
                    {locations.map(loc => {
                      const count = locationBookCounts[loc.name] || 0;
                      return (
                        <div
                          key={loc.id}
                          className="flex items-center justify-between bg-surface-container-low rounded-xl px-3 py-2 border border-outline-variant/20"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-4 h-4 text-secondary flex-shrink-0" />
                            <span className="text-sm font-semibold text-on-surface truncate">{loc.name}</span>
                            <span className="text-[10px] font-mono text-outline">{count} 册</span>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const newName = prompt(`编辑该地点名称 (原：${loc.name}) :`, loc.name);
                                if (newName && newName.trim() && newName.trim() !== loc.name) {
                                  const cleanNew = newName.trim();
                                  setLocations(locations.map(l => l.id === loc.id ? { ...l, name: cleanNew } : l));
                                  setBooks(books.map(bk => ({
                                    ...bk,
                                    locations: bk.locations.map(l => l === loc.name ? cleanNew : l)
                                  })));
                                  triggerToast(`据点名称已成功更新为「${cleanNew}」`, 'success');
                                }
                              }}
                              className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container-high rounded-full transition-colors"
                              title="修改名称"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLocation(loc.id, loc.name)}
                              className="p-1.5 text-error hover:bg-error-container/30 rounded-full transition-colors"
                              title="删除据点"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLocationModal(true)}
                    className="w-full py-2.5 rounded-xl border border-dashed border-secondary/40 text-secondary hover:bg-secondary/10 text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95"
                  >
                    <PlusCircle className="w-4 h-4" />
                    添加全新据点
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveBook} className="space-y-6">
              
              {/* Cover Art Selector Row */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                
                <div className="md:col-span-4 flex flex-col items-center gap-3">
                  <div className="w-36 h-52 bg-surface-container-low rounded-2xl overflow-hidden book-card-shadow border-4 border-surface shadow-2xl relative group">
                    <img
                      src={formCoverImage}
                      alt="PREVIEW COVER"
                      className="w-full h-full object-cover transition-transform"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2 text-center text-white text-[9px] font-semibold">
                      点选右侧封面集快速替换
                    </div>
                  </div>
                  <span className="text-xs text-outline/80 font-semibold uppercase tracking-wider font-mono">图书护封预览</span>
                </div>

                <div className="md:col-span-8 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-sm font-bold text-primary">精选古典艺术护封集</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRecognizeTitleFromCover}
                        disabled={coverRecognitionLoading}
                        className="text-[11px] font-bold text-primary hover:text-secondary border border-primary/30 rounded-lg px-2.5 py-1 flex items-center gap-1 active:scale-95 transition-all disabled:opacity-50"
                        title={'\u4ece\u5f53\u524d\u5c01\u9762\u7167\u7247\u4e2d\u8bc6\u522b\u4e66\u540d'}
                      >
                        {coverRecognitionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanLine className="w-3.5 h-3.5" />}
                        {coverRecognitionLoading ? '\u8bc6\u522b\u4e2d...' : '\u8bc6\u522b\u4e66\u540d'}
                      </button>
                      <button
                        type="button"
                        onClick={handlePickCover}
                        className="text-[11px] font-bold text-secondary hover:text-primary border border-secondary/30 rounded-lg px-2.5 py-1 flex items-center gap-1 active:scale-95 transition-all"
                        title={'\u62cd\u4e00\u5f20\u5c01\u9762\u6216\u4ece\u76f8\u518c\u9009\u62e9'}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {'\u62cd/\u9009\u5c01\u9762'}
                      </button>
                    </div>
                  </div>
                  
                  {/* Grid of presets */}
                  <div className="grid grid-cols-4 gap-2">
                    {coverPresetOptions.map((opt) => {
                      const isSelected = formCoverImage === opt.url;
                      return (
                        <button
                          key={opt.url}
                          type="button"
                          onClick={() => setFormCoverImage(opt.url)}
                          className={`aspect-[2/3] rounded-lg overflow-hidden border-2 relative transition-all active:scale-95 ${isSelected ? 'border-secondary shadow-md ring-2 ring-secondary/20' : 'border-transparent opacity-60 hover:opacity-100'}`}
                          title={opt.label}
                        >
                          <img src={opt.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          {isSelected && (
                            <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                              <Check className="w-6 h-6 text-white stroke-[3px]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Editable Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Title */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-bold text-primary">图书名称 <span className="text-error">*</span></label>
                    <button
                      type="button"
                      onClick={handleAiFill}
                      disabled={aiLoading}
                      className="text-[11px] font-bold text-secondary hover:text-primary border border-secondary/30 rounded-lg px-2.5 py-1 flex items-center gap-1 active:scale-95 transition-all disabled:opacity-50"
                      title="基于当前书名调用 DeepSeek 自动补全作者/出版社/概要/分类"
                    >
                      {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      {aiLoading ? 'AI 思考中…' : 'AI 智能填充'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="例如：时间的秩序, 瓦尔登湖..."
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-sm"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                  />
                </div>

                {/* Author */}
                <div className="space-y-1">
                  <label className="block text-sm font-bold text-primary">著作者名称 <span className="text-error">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="例如：卡洛·罗韦利, 海德格尔..."
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-sm"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                  />
                </div>

                {/* Publisher */}
                <div className="space-y-1">
                  <label className="block text-sm font-bold text-primary">出版机构</label>
                  <input
                    type="text"
                    placeholder="例如：湖南科学技术出版社..."
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-sm"
                    value={formPublisher}
                    onChange={(e) => setFormPublisher(e.target.value)}
                  />
                </div>

                {/* Category Picker */}
                <div className="space-y-1">
                  <label className="block text-sm font-bold text-primary">学科分类</label>
                  <button
                    type="button"
                    onClick={() => setShowCategoryPicker(true)}
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-sm text-left flex items-center justify-between group hover:border-primary/50 transition-all"
                  >
                    <span className="text-on-surface font-medium">{formCategory}</span>
                    <ChevronUp className="w-4 h-4 text-outline-variant group-hover:text-primary transition-colors rotate-180" />
                  </button>
                </div>

              </div>

              {/* Story/Summary Paragraph Textarea */}
              <div className="space-y-1.5 animate-fadeIn">
                <label className="block text-sm font-bold text-primary">故事梗概 / 哲思评论</label>
                <textarea
                  placeholder="在此沉淀该作品背后的诗意和它的深刻精髄。例如描写人类生存论或物理学中那无始无终的时间观念..."
                  rows={4}
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/40 rounded-2xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-sm leading-relaxed"
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                />
              </div>

              {/* Custom Tags Section */}
              <div className="bg-surface-container-low/50 p-4 rounded-2xl border border-outline-variant/10 space-y-3">
                <label className="block text-sm font-bold text-primary">流转标签徽标</label>
                
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="输入标签(如: 经典, 物理学, 史学)后轻点添加"
                    className="flex-grow px-3 py-1.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none text-xs"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-4 py-1.5 bg-primary-container text-on-primary-container border border-primary-container rounded-xl text-xs font-semibold hover:shadow-md active:scale-95 transition-all flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加新标
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {formTags.map((tg, idx) => (
                    <span
                      key={`${tg}-${idx}`}
                      className="bg-surface-container-highest text-on-surface-variant font-medium text-xs px-2.5 py-1 rounded-lg flex items-center gap-1.5"
                    >
                      {tg}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(idx)}
                        className="text-error/75 hover:text-error hover:bg-error/10 p-0.5 rounded"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {formTags.length === 0 && (
                    <span className="text-xs text-outline/70">无任何附加标签徽标，可在上方自定义添加。</span>
                  )}
                </div>
              </div>

              {/* Locations Checklist */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-bold text-primary">藏书据点 (物理归家)</label>
                  <button
                    type="button"
                    onClick={() => setShowLocationModal(true)}
                    className="text-xs text-secondary hover:text-primary font-bold flex items-center gap-0.5"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>添加全新地点</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {locations.map(loc => {
                    const isSelected = formLocations.includes(loc.name);
                    return (
                      <button
                        key={loc.name}
                        type="button"
                        onClick={() => handleToggleLocationInForm(loc.name)}
                        className={`px-4 py-2.5 rounded-xl border font-semibold text-xs transition-all flex items-center gap-2 active:scale-95 ${isSelected ? 'bg-primary-fixed border-primary text-on-primary-fixed ring-2 ring-primary-fixed/20 shadow-sm' : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:border-outline'}`}
                      >
                        <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-primary' : 'text-outline/70'}`} />
                        <span>{loc.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-primary stroke-[3px]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Purchase Details & Status */}
              <div className="bg-surface-container-low/50 p-4 rounded-2xl border border-outline-variant/10 grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Status Segment */}
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-primary">当前阅读状态</label>
                  <div className="flex flex-col gap-1.5">
                    {[
                      { val: 'unread', label: '未读 / 静待开启' },
                      { val: 'reading', label: '正在阅读中' },
                      { val: 'read', label: '已全本读完' }
                    ].map(st => {
                      const isActive = formStatus === st.val;
                      return (
                        <button
                          key={st.val}
                          type="button"
                          onClick={() => {
                            setFormStatus(st.val as any);
                            if (st.val === 'read') setFormProgress(100);
                            if (st.val === 'unread') setFormProgress(0);
                          }}
                          className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold text-left transition-all ${isActive ? 'bg-primary-container text-on-primary-container border-primary-container shadow-sm' : 'bg-surface border-outline-variant/30 text-on-surface-variant hover:bg-surface-container hover:border-primary/30'}`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Progress slider if currently reading */}
                <div className="space-y-2 md:col-span-2 flex flex-col justify-between">
                  <div>
                    <label className="block text-sm font-bold text-primary">
                      阅读进度记录 ：<span className="text-secondary font-mono text-base font-bold">{formProgress}%</span>
                    </label>
                    <p className="text-[11px] text-outline/80 leading-normal">
                      拖动滑块或修改进度。若标记为「已读」，将强制恒定在 100%。「未读」恒定为 0%。
                    </p>
                  </div>

                  <div className="pb-3 pt-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      disabled={formStatus !== 'reading'}
                      className="w-full accent-secondary h-2 bg-surface-container-high rounded-lg cursor-pointer disabled:opacity-50"
                      value={formProgress}
                      onChange={(e) => setFormProgress(Number(e.target.value))}
                    />
                    <div className="flex justify-between text-[10px] text-outline font-medium mt-1 font-mono">
                      <span>0%</span>
                      <span>25%</span>
                      <span>50%</span>
                      <span>75%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Purchase platform and date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-1">
                  <label className="block text-sm font-bold text-primary flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-secondary" />
                    <span>购入时间</span>
                  </label>
                  <input
                    type="date"
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none"
                    value={formPurchaseDate}
                    onChange={(e) => setFormPurchaseDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-bold text-primary">购入平台/来源</label>
                  <select
                    className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none"
                    value={formPurchasePlatform}
                    onChange={(e) => setFormPurchasePlatform(e.target.value)}
                  >
                    {PLATFORMS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Form Bottom Save Actions */}
              <div className="pt-4 border-t border-surface-container-high flex gap-3">
                <button
                  type="submit"
                  className="flex-grow bg-primary-container text-on-primary-container border border-primary-container hover:shadow-lg px-6 py-3.5 rounded-full font-bold text-base transition-all duration-300 shadow-sm flex items-center justify-center gap-2 active:scale-98"
                >
                  <span>💾 保存到书架 Shelf</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setActiveTab('home');
                  }}
                  className="px-6 py-3.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant font-bold text-sm rounded-full transition-colors active:scale-98"
                >
                  取消
                </button>
              </div>

            </form>
          </div>
        )}

        {/* TAB 3: Wishlist ("想读清单") */}
        {activeTab === 'wishlist' && (
          <div className="space-y-6 animate-fadeIn duration-500 max-w-4xl mx-auto">
            
            {/* Search/Adding layout */}
            <section className="bg-surface-container-low rounded-3xl p-5 border border-outline-variant/20 shadow-sm">
              <form onSubmit={handleAddWishlist} className="space-y-3">
                <label className="block text-sm font-bold text-primary">添加想读的图书（输入书名、作者或 ISBN）</label>
                <div className="relative flex gap-2">
                  <div className="relative flex-grow">
                    <PlusCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-outline-variant" />
                    <input
                      type="text"
                      className="w-full pl-12 pr-4 py-3 bg-surface-container-lowest border border-outline-variant/40 rounded-2xl focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/20 placeholder:text-outline-variant text-sm text-on-surface"
                      placeholder="时间的礼物、阅读的力量、禅与摩托车维修艺术..."
                      value={wishlistSearch}
                      onChange={(e) => setWishlistSearch(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-primary-container text-on-primary-container border border-primary-container hover:shadow-md px-6 rounded-2xl font-semibold text-sm transition-all active:scale-95"
                  >
                    搜索并想读
                  </button>
                </div>
              </form>
            </section>

            {/* Wishlist header */}
            <div className="flex justify-between items-end">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">想读清单</h2>
                <p className="text-xs sm:text-sm text-on-surface-variant/70 mt-1">在这里静候灵感的触碰</p>
              </div>
              <span className="text-xs bg-surface-container-highest font-bold text-on-surface px-3 py-1.5 rounded-full">
                共 {wishlist.length} 本想读
              </span>
            </div>

            {/* Wishlist Grid */}
            {wishlist.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-2xl py-12 px-4 shadow-sm border border-outline-variant/15 text-center">
                <Bookmark className="w-12 h-12 text-outline/40 mx-auto mb-3" />
                <p className="text-base font-medium text-on-surface-variant">清单空空如也</p>
                <p className="text-xs text-on-surface-variant/50 max-w-xs mt-1.5 mx-auto leading-relaxed">
                  暂时没有想读的图书？在上方搜索框内输入灵感书名并轻点按钮，开始打造您的愿望清单吧。
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {wishlist.map((wish) => (
                  <div
                    key={wish.id}
                    className="group bg-surface-container-lowest rounded-2xl p-4 book-card-shadow flex gap-4 transition-all hover:-translate-y-1 hover:shadow-lg border border-outline-variant/10 relative"
                  >
                    {/* Cover (ratio 2/3) */}
                    <div className="w-20 sm:w-24 h-28 sm:h-36 flex-shrink-0 relative overflow-hidden rounded-xl shadow-md border border-outline-variant/20">
                      <img
                        src={wish.coverImage}
                        alt={wish.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Book Metadata details */}
                    <div className="flex flex-col justify-between overflow-hidden flex-grow py-1">
                      <div>
                        <div className="flex justify-between items-start gap-1">
                          <h3 className="font-serif font-extrabold text-primary text-base sm:text-lg line-clamp-1">
                            {wish.title}
                          </h3>
                        </div>
                        <p className="text-xs font-semibold text-secondary mt-0.5">{wish.author}</p>
                        <p className="text-[10px] text-outline mt-0.5">{wish.publisher}</p>
                        <p className="text-xs text-on-surface-variant/70 line-clamp-2 mt-2 leading-relaxed">
                          {wish.description}
                        </p>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-surface-container-high">
                        <span className="text-[10px] text-outline flex items-center gap-1 font-mono font-medium">
                          <Calendar className="w-3 h-3 text-secondary" />
                          {wish.wishDate}
                        </span>

                        <div className="flex gap-2">
                          <button
                            onClick={() => handlePromoteWishlistToShelf(wish)}
                            className="bg-primary-container text-on-primary-container border border-primary-container hover:shadow-sm text-[10px] py-1 px-2.5 rounded-lg active:scale-90 font-bold transition-all flex items-center gap-1"
                            title="把书移入物理书架中"
                          >
                            <Check className="w-3 h-3" />
                            <span>移入书架</span>
                          </button>
                          <button
                            onClick={() => handleDeleteWishlist(wish.id, wish.title)}
                            className="text-on-surface-variant hover:text-error hover:bg-error/10 p-1 rounded-lg transition-all"
                            title="删除所选"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: 我的 (Profile / Settings) */}
        {activeTab === 'profile' && (
          <div className="space-y-6 animate-fadeIn duration-500 max-w-4xl mx-auto">

            {/* User profile card */}
            <section className="bg-surface-container-low rounded-3xl p-6 border border-outline-variant/20 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shadow-inner flex-shrink-0">
                  <span className="font-serif text-2xl font-bold">
                    {user.avatar}
                  </span>
                </div>
                <div className="min-w-0 flex-grow">
                  <h2 className="font-serif text-xl font-bold text-primary truncate">{user.nickname}</h2>
                  <p className="text-xs text-on-surface-variant/70 mt-1 truncate">
                    {user.provider === 'wechat' ? '微信登录' : `手机号 ${user.phone}`}
                  </p>
                  <span className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/10 text-secondary border border-secondary/20">
                    <Sparkles className="w-3 h-3" />
                    {user.provider === 'wechat' ? '微信书友' : '已认证书友'}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-full text-xs font-bold bg-surface-container-high text-on-surface-variant hover:bg-error-container/30 hover:text-error transition-all active:scale-95 flex-shrink-0"
                >
                  退出登录
                </button>
              </div>
            </section>

            {/* Collection stats */}
            <section className="bg-surface-container-low rounded-3xl p-6 border border-outline-variant/20 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-1.5 h-5 bg-primary rounded-full" />
                <h3 className="font-serif text-base font-bold text-primary">馆藏统计</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="text-center bg-surface-container-lowest p-3 rounded-2xl book-card-shadow border border-outline-variant/10">
                  <span className="text-2xl font-mono font-bold text-primary">{books.length}</span>
                  <p className="text-[10px] text-outline font-bold uppercase mt-1">馆藏总册</p>
                </div>
                <div className="text-center bg-surface-container-lowest p-3 rounded-2xl book-card-shadow border border-outline-variant/10">
                  <span className="text-2xl font-mono font-bold text-secondary">
                    {books.filter(b => b.status === 'reading').length}
                  </span>
                  <p className="text-[10px] text-outline font-bold uppercase mt-1">在读经典</p>
                </div>
                <div className="text-center bg-surface-container-lowest p-3 rounded-2xl book-card-shadow border border-outline-variant/10">
                  <span className="text-2xl font-mono font-bold text-on-surface-variant">
                    {books.filter(b => b.status === 'read').length}
                  </span>
                  <p className="text-[10px] text-outline font-bold uppercase mt-1">攻读毕本</p>
                </div>
                <div className="text-center bg-surface-container-lowest p-3 rounded-2xl book-card-shadow border border-outline-variant/10">
                  <span className="text-2xl font-mono font-bold text-primary-fixed-dim">
                    {wishlist.length}
                  </span>
                  <p className="text-[10px] text-outline font-bold uppercase mt-1">想读清单</p>
                </div>
              </div>
            </section>

            {/* Settings / About */}
            <section className="bg-surface-container-low rounded-3xl border border-outline-variant/20 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-6 pt-5 pb-3">
                <span className="w-1.5 h-5 bg-secondary rounded-full" />
                <h3 className="font-serif text-base font-bold text-primary">设置 / 关于</h3>
              </div>
              <div className="divide-y divide-surface-container-high">
                <div className="w-full flex items-center justify-between px-6 py-4">
                  <span className="flex items-center gap-3 text-sm text-on-surface">
                    {theme === 'dark' ? <Moon className="w-4 h-4 text-secondary" /> : <Sun className="w-4 h-4 text-secondary" />}
                    系统模式
                  </span>
                  <div className="flex bg-surface-container-high p-1 rounded-lg gap-1">
                    <button
                      onClick={() => setTheme('light')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${theme === 'light' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                    >
                      <Sun className="w-3 h-3" />
                      浅色
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${theme === 'dark' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                    >
                      <Moon className="w-3 h-3" />
                      深色
                    </button>
                  </div>
                </div>

                {/* AI 模型配置 (OpenAI 兼容) */}
                <div className="w-full px-6 py-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <ServerCog className="w-4 h-4 text-secondary" />
                    <span className="text-sm font-bold text-on-surface">AI 模型配置</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-surface-container-high text-on-surface-variant">
                      OpenAI 兼容
                    </span>
                    {aiConfig.apiKey && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-secondary/15 text-secondary">
                        已配置
                      </span>
                    )}
                  </div>

                  {/* Provider preset */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-on-surface-variant/80">服务商预设</label>
                    <div className="flex bg-surface-container-high p-1 rounded-lg gap-1">
                      <button
                        onClick={() => applyProviderPreset('deepseek')}
                        className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${aiProviderPreset === 'deepseek' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                      >
                        DeepSeek
                      </button>
                      <button
                        onClick={() => applyProviderPreset('custom')}
                        className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${aiProviderPreset === 'custom' ? 'bg-surface text-primary shadow-sm' : 'text-on-surface-variant/60 hover:text-primary'}`}
                      >
                        自定义 (OpenAI 兼容)
                      </button>
                    </div>
                    <p className="text-[10px] text-outline/80 leading-relaxed">
                      选择「自定义」可填入任何兼容 OpenAI Chat Completions 规范的服务 (如 OpenAI、月之暗面、智谱等)。
                    </p>
                  </div>

                  {/* Base URL */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-on-surface-variant/80">服务地址 (Base URL)</label>
                    <input
                      type="text"
                      placeholder="https://api.deepseek.com"
                      className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/40 rounded-lg text-xs font-mono focus:outline-none focus:border-primary"
                      value={aiConfigDraft.baseURL}
                      onChange={(e) => {
                        setAiConfigDraft({ ...aiConfigDraft, baseURL: e.target.value });
                        setAiProviderPreset('custom');
                      }}
                    />
                  </div>

                  {/* Model */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-on-surface-variant/80">模型名称 (Model)</label>
                    <input
                      type="text"
                      placeholder="例如 deepseek-chat / gpt-4o-mini / moonshot-v1-8k"
                      className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/40 rounded-lg text-xs font-mono focus:outline-none focus:border-primary"
                      value={aiConfigDraft.model}
                      onChange={(e) => setAiConfigDraft({ ...aiConfigDraft, model: e.target.value })}
                    />
                  </div>

                  {/* API Key (masked, paste-to-overwrite) */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-on-surface-variant/80 flex items-center gap-1">
                      <Key className="w-3 h-3" />
                      API Key
                      <span className="text-[10px] font-mono text-outline/70 ml-1">
                        {aiConfigDraft.apiKey
                          ? `已配置 (${aiConfigDraft.apiKey.length} 位)`
                          : '未配置'}
                      </span>
                    </label>
                    <div className="flex gap-1.5">
                      <div className="relative flex-grow">
                        <input
                          type={aiKeyVisible ? 'text' : 'password'}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="粘贴你的 API Key 以覆盖当前配置"
                          className="w-full px-3 py-2 pr-9 bg-surface-container-low border border-outline-variant/40 rounded-lg text-xs font-mono focus:outline-none focus:border-primary"
                          value={aiConfigDraft.apiKey}
                          onChange={(e) => setAiConfigDraft({ ...aiConfigDraft, apiKey: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => setAiKeyVisible(v => !v)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary p-1"
                          title={aiKeyVisible ? '隐藏 API Key' : '临时显示 API Key (核对用)'}
                        >
                          {aiKeyVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyApiKey}
                        disabled={!aiConfig.apiKey}
                        className="px-2.5 py-2 bg-surface-container-high hover:bg-secondary/15 text-on-surface-variant hover:text-secondary rounded-lg text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        title="复制已保存的 API Key (不显示在屏幕上)"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        复制
                      </button>
                    </div>
                    <p className="text-[10px] text-outline/80 leading-relaxed">
                      API Key 仅保存在本机 localStorage 中，不会以明文显示。可点击「复制」获取当前已保存的 Key。
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAiConfig}
                    className="w-full bg-primary-container text-on-primary-container border border-primary-container hover:shadow-md py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                  >
                    <Save className="w-3.5 h-3.5" />
                    保存配置
                  </button>
                </div>
                <button
                  onClick={() => {
                    if (confirm('将清空本机所有馆藏、心愿与据点数据，且无法恢复。确定继续吗？')) {
                      localStorage.removeItem('booknest_books');
                      localStorage.removeItem('booknest_wishlist');
                      localStorage.removeItem('booknest_locations');
                      setBooks(INITIAL_BOOKS);
                      setWishlist(INITIAL_WISHLIST);
                      setLocations(INITIAL_LOCATIONS);
                      triggerToast('本地数据已重置为初始状态', 'info');
                    }
                  }}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-surface-container transition-colors text-left"
                >
                  <span className="flex items-center gap-3 text-sm text-on-surface">
                    <Trash2 className="w-4 h-4 text-error" />
                    清空本地数据
                  </span>
                  <ChevronRight className="w-4 h-4 text-outline/50" />
                </button>
                <button
                  onClick={() => triggerToast('书屿 Booksle · 个人图书馆。为每一本书寻找归宿。', 'info')}
                  className="w-full flex items-center justify-between px-6 py-4 hover:bg-surface-container transition-colors text-left"
                >
                  <span className="flex items-center gap-3 text-sm text-on-surface">
                    <Book className="w-4 h-4 text-secondary" />
                    关于书屿
                  </span>
                  <ChevronRight className="w-4 h-4 text-outline/50" />
                </button>
                <div className="w-full flex items-center justify-between px-6 py-4">
                  <span className="flex items-center gap-3 text-sm text-on-surface-variant">
                    <Tag className="w-4 h-4 text-outline" />
                    应用版本
                  </span>
                  <span className="text-xs font-mono text-outline">Booksle 1.0.0</span>
                </div>
              </div>
            </section>

          </div>
        )}

      </main>

      {/* UNIFIED HORIZONTAL BOTTOM NAVBAR (Sleek Mobile App Style) */}
      <nav id="app-bottom-nav" className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-sm z-50 flex justify-around items-center px-2 py-2 bg-nav-bg backdrop-blur-xl border border-outline-variant/30 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
        
        {/* Nav Home */}
        <button
          id="nav-tab-home"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-300 relative ${activeTab === 'home' ? 'text-amber-500 scale-102' : 'text-on-surface-variant hover:text-primary'}`}
        >
          <HomeIcon className="w-5 h-5" />
          <span className="text-[9px] font-bold mt-1 font-serif italic">首页</span>
          {activeTab === 'home' && (
            <span className="absolute bottom-0 w-1 h-1 rounded-full bg-amber-500"></span>
          )}
        </button>

        {/* Nav Add */}
        <button
          id="nav-tab-add"
          onClick={() => {
            resetForm();
            setActiveTab('add');
          }}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-300 relative ${activeTab === 'add' ? 'text-amber-500 scale-102' : 'text-on-surface-variant hover:text-primary'}`}
        >
          <Plus className="w-5 h-5" />
          <span className="text-[9px] font-bold mt-1 font-serif italic">添加</span>
          {activeTab === 'add' && (
            <span className="absolute bottom-0 w-1 h-1 rounded-full bg-amber-500"></span>
          )}
        </button>

        {/* Nav Wishlist */}
        <button
          id="nav-tab-wishlist"
          onClick={() => setActiveTab('wishlist')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-300 relative ${activeTab === 'wishlist' ? 'text-amber-500 scale-102' : 'text-on-surface-variant hover:text-primary'}`}
        >
          <Bookmark className="w-5 h-5" />
          <span className="text-[9px] font-bold mt-1 font-serif italic">心愿</span>
          {activeTab === 'wishlist' && (
            <span className="absolute bottom-0 w-1 h-1 rounded-full bg-amber-500"></span>
          )}
        </button>

        {/* Nav Profile/Locations */}
        <button
          id="nav-tab-profile"
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-300 relative ${activeTab === 'profile' ? 'text-amber-500 scale-102' : 'text-on-surface-variant hover:text-primary'}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[9px] font-bold mt-1 font-serif italic">我的</span>
          {activeTab === 'profile' && (
            <span className="absolute bottom-0 w-1 h-1 rounded-full bg-amber-500"></span>
          )}
        </button>

      </nav>

      {/* MODAL 1: ADD NEW LOCATION据点 DEFINITION */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 bg-primary/25 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-surface rounded-3xl w-full max-w-sm p-6 shadow-2xl border border-outline-variant/30 animate-scaleUp">
            <div className="flex justify-between items-center pb-3 border-b border-surface-container-high">
              <h3 className="font-serif text-base font-bold text-primary flex items-center gap-1.5">
                <MapPin className="text-secondary w-5 h-5" />
                <span>添加新藏书据点</span>
              </h3>
              <button
                onClick={() => setShowLocationModal(false)}
                className="text-on-surface-variant hover:text-error p-1 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLocation} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-outline">存放据点/书房名称 (如: 主卧室、北面书架、公司办公室)</label>
                <input
                  type="text"
                  required
                  placeholder="请输入您的书房/位置标签..."
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/40 rounded-xl focus:outline-none focus:border-primary text-sm"
                  value={newLocName}
                  onChange={(e) => setNewLocName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-outline">地标徽标类型</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { val: 'home_pin', label: '家舍' },
                    { val: 'apartment', label: '公寓' },
                    { val: 'school', label: '阁阁' },
                    { val: 'book_drawer', label: '书屉' }
                  ].map(iconOpt => (
                    <button
                      key={iconOpt.val}
                      type="button"
                      onClick={() => setNewLocIcon(iconOpt.val as any)}
                      className={`py-2 px-1 rounded-xl border text-[10px] font-bold text-center transition-all ${newLocIcon === iconOpt.val ? 'bg-secondary text-white border-secondary' : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant'}`}
                    >
                      {iconOpt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-primary-container text-on-primary-container border border-primary-container hover:shadow-md py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 duration-100"
              >
                确定创建
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIRTUAL BARCODE SCANNER SIMULATION */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-primary/25 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-surface rounded-3xl w-full max-w-md p-6 shadow-2xl border border-outline-variant/30 animate-scaleUp text-center">
            <div className="flex justify-between items-center pb-3 border-b border-surface-container-high">
              <h3 className="font-serif text-base font-bold text-primary flex items-center gap-1.5">
                <QrCode className="text-secondary w-5 h-5" />
                <span>书本条形码 / ISBN 扫码器</span>
              </h3>
              <button
                onClick={() => setShowQrModal(false)}
                className="text-on-surface-variant hover:text-error p-1 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="my-6 space-y-4">
              <div className="w-32 h-32 border-4 border-dashed border-secondary rounded-2xl mx-auto flex items-center justify-center relative overflow-hidden bg-primary/5">
                <div className="absolute w-full h-1 bg-secondary shadow-lg animate-bounce inset-x-0"></div>
                <QrCode className="w-12 h-12 text-secondary/35" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-primary">扫描 ISBN 条码 或 预加载演示数据</p>
                <p className="text-xs text-outline/85 leading-normal max-w-sm mx-auto">
                  点击「扫描 ISBN 条码（真实相机）」会用手机相机扫书本背后的条码，并自动调用 AI 补全信息。下方为预置的演示数据，便于快速体验。
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={handleRealScan}
                disabled={scanBusy}
                className="w-full py-2.5 px-3 bg-secondary/15 hover:bg-secondary text-secondary hover:text-white border border-secondary/40 text-xs font-bold rounded-xl transition-all text-left flex justify-between items-center disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5">
                  {scanBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanLine className="w-3.5 h-3.5" />}
                  扫描 ISBN 条码（真实相机）
                </span>
                <span className="text-[10px] opacity-60">相机 &rarr;</span>
              </button>
              <button
                onClick={() => handleSimulatedScan('order')}
                className="w-full py-2.5 px-3 bg-primary/5 hover:bg-primary text-primary hover:text-on-primary border border-primary/20 text-xs font-bold rounded-xl transition-all text-left flex justify-between items-center"
              >
                <span>扫描《时间的秩序 / La natura del tempo》</span>
                <span className="text-[10px] opacity-60">扫一扫 &rarr;</span>
              </button>
              <button
                onClick={() => handleSimulatedScan('zen')}
                className="w-full py-2.5 px-3 bg-primary/5 hover:bg-primary text-primary hover:text-on-primary border border-primary/20 text-xs font-bold rounded-xl transition-all text-left flex justify-between items-center"
              >
                <span>扫描《禅与摩托车维修艺术 / Zen motorcycle》</span>
                <span className="text-[10px] opacity-60">扫一扫 &rarr;</span>
              </button>
              <button
                onClick={() => handleSimulatedScan('random')}
                className="w-full py-2.5 px-3 bg-secondary/5 hover:bg-secondary text-secondary hover:text-white border border-secondary/20 text-xs font-bold rounded-xl transition-all text-left flex justify-between items-center"
              >
                <span>扫描随机书码 (《自私的基因》等)</span>
                <span className="text-[10px] opacity-60">扫一扫 &rarr;</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: SHARING BOOK CARD */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-primary/25 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-surface rounded-3xl w-full max-w-xs p-6 shadow-2xl border border-outline-variant/30 text-center space-y-4 animate-scaleUp">
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Share2 className="w-6 h-6" />
            </div>
            
            <div className="space-y-1">
              <h3 className="font-serif text-base font-bold text-primary">藏本流转分享成功</h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                《{showShareModal.bookTitle}》的书友流转金质卡片已准备就绪。书摘和位置备注已复制至剪贴板，您可以在微信、小红书等随时发送给读书好友。
              </p>
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(`我在书屿【Booksle】收藏并开始阅读了新书《${showShareModal.bookTitle}》，快来和我一起共享藏书吧！`);
                setShowShareModal(null);
                triggerToast('流转语已成功拷贝至系统剪贴板', 'success');
              }}
              className="w-full bg-primary-container text-on-primary-container border border-primary-container hover:shadow-md py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
            >
              一键拷贝并关闭
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: CHINESE CAMERA / PHOTOS PICKER */}
      {showCameraPicker && (
        <div className="fixed inset-0 z-50 bg-primary/30 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-fadeIn">
          <div className="bg-surface rounded-3xl w-full max-w-sm shadow-2xl border border-outline-variant/30 animate-scaleUp overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b border-surface-container-high">
              <h3 className="font-serif text-base font-bold text-primary flex items-center gap-1.5">
                <Camera className="w-5 h-5 text-secondary" />
                <span>选择封面图片来源</span>
              </h3>
              <p className="text-[11px] text-on-surface-variant/70 mt-1">请选择获取图片的方式</p>
            </div>

            <div className="p-3 space-y-2">
              <button
                type="button"
                onClick={() => handleCameraCapture('camera')}
                className="w-full flex items-center gap-3 px-4 py-3.5 bg-surface-container-low hover:bg-secondary/10 rounded-2xl border border-outline-variant/30 hover:border-secondary/40 transition-all text-left active:scale-[0.98]"
              >
                <div className="w-10 h-10 rounded-full bg-secondary/15 text-secondary flex items-center justify-center flex-shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="flex-grow min-w-0">
                  <p className="text-sm font-bold text-on-surface">拍照</p>
                  <p className="text-[10px] text-on-surface-variant/70 mt-0.5">调用相机拍摄当前图书封面</p>
                </div>
                <ChevronRight className="w-4 h-4 text-outline/50 flex-shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleCameraCapture('photos')}
                className="w-full flex items-center gap-3 px-4 py-3.5 bg-surface-container-low hover:bg-primary/10 rounded-2xl border border-outline-variant/30 hover:border-primary/40 transition-all text-left active:scale-[0.98]"
              >
                <div className="w-10 h-10 rounded-full bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                  <Grid className="w-5 h-5" />
                </div>
                <div className="flex-grow min-w-0">
                  <p className="text-sm font-bold text-on-surface">从相册选择</p>
                  <p className="text-[10px] text-on-surface-variant/70 mt-0.5">从手机相册中挑选一张现有图片</p>
                </div>
                <ChevronRight className="w-4 h-4 text-outline/50 flex-shrink-0" />
              </button>
            </div>

            <div className="p-3 pt-1">
              <button
                type="button"
                onClick={() => setShowCameraPicker(false)}
                className="w-full py-2.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant rounded-2xl text-xs font-bold transition-colors active:scale-95"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CATEGORY PICKER — Bottom Sheet Style */}
      {showCategoryPicker && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center animate-fadeIn" onClick={() => setShowCategoryPicker(false)}>
          <div
            className="bg-surface rounded-t-3xl w-full max-w-md shadow-2xl border-t border-outline-variant/20 animate-slideUp max-h-[70vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 pb-2 border-b border-surface-container-high">
              <div className="w-12 h-1 bg-outline-variant/30 rounded-full mx-auto mb-3"></div>
              <h3 className="font-serif text-lg font-bold text-primary text-center">选择学科分类</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {CATEGORIES.map(cat => {
                const isSelected = formCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setFormCategory(cat);
                      setShowCategoryPicker(false);
                    }}
                    className={`w-full px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface border border-transparent'
                    }`}
                  >
                    <span>{cat}</span>
                    {isSelected && <Check className="w-4.5 h-4.5 text-primary" />}
                  </button>
                );
              })}
            </div>

            <div className="p-3 pt-1">
              <button
                type="button"
                onClick={() => setShowCategoryPicker(false)}
                className="w-full py-3 bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant rounded-2xl text-sm font-bold transition-colors active:scale-95"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: FILTER PANEL — Advanced Filters */}
      {showFilterPanel && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center animate-fadeIn" onClick={() => setShowFilterPanel(false)}>
          <div
            className="bg-surface rounded-t-3xl w-full max-w-md shadow-2xl border-t border-outline-variant/20 animate-slideUp max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 pb-2 border-b border-surface-container-high">
              <div className="w-12 h-1 bg-outline-variant/30 rounded-full mx-auto mb-3"></div>
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-bold text-primary">筛选馆藏</h3>
                <button
                  onClick={() => { setLocationFilter('all'); setCategoryFilter('all'); }}
                  className="text-xs text-secondary font-semibold hover:underline"
                >
                  重置全部
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Location Filter */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  藏书地点
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setLocationFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      locationFilter === 'all'
                        ? 'bg-primary-container text-on-primary-container border border-primary-container shadow-sm'
                        : 'bg-surface-container-high text-on-surface-variant hover:bg-primary-container hover:text-on-primary-container'
                    }`}
                  >
                    全部地点
                  </button>
                  {locations.map(loc => {
                    const count = books.filter(b => b.locations.includes(loc.name)).length;
                    return (
                      <button
                        key={loc.id}
                        onClick={() => setLocationFilter(loc.name)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                          locationFilter === loc.name
                            ? 'bg-primary-container text-on-primary-container border border-primary-container shadow-sm'
                            : 'bg-surface-container-high text-on-surface-variant hover:bg-primary-container hover:text-on-primary-container'
                        }`}
                      >
                        {loc.name}
                        <span className="opacity-60">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category Filter */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  学科分类
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      categoryFilter === 'all'
                        ? 'bg-secondary text-on-secondary shadow-sm'
                        : 'bg-surface-container-high text-on-surface-variant hover:bg-secondary/10 hover:text-secondary'
                    }`}
                  >
                    全部分类
                  </button>
                  {CATEGORIES.map(cat => {
                    const count = books.filter(b => b.category === cat).length;
                    return (
                      <button
                        key={cat}
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                          categoryFilter === cat
                            ? 'bg-secondary text-on-secondary shadow-sm'
                            : 'bg-surface-container-high text-on-surface-variant hover:bg-secondary/10 hover:text-secondary'
                        }`}
                      >
                        {cat}
                        <span className="opacity-60">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 pt-3 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setShowFilterPanel(false)}
                className="w-full py-3 bg-primary-container text-on-primary-container border border-primary-container hover:shadow-md rounded-2xl text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                查看 {filteredBooks.length} 本藏书
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM DYNAMIC TOAST */}
      {toast && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border border-outline-variant/20 bg-surface-container-highest animate-bounce text-xs font-bold text-primary transition-all">
          <span className="w-2 h-2 rounded-full bg-secondary"></span>
          <span>{toast.message}</span>
        </div>
      )}

    </div>
  );
}
