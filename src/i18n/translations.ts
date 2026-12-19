export type SupportedLanguage = 'vi' | 'en' | 'th' | 'ko' | 'ja' | 'zh';

export interface LanguageOption {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'vi', name: 'Tiếng Việt', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'zh', name: 'Chinese', nativeName: '简体中文', flag: '🇨🇳' },
];

export interface TranslationDictionary {
  brandName: string;
  brandSlogan: string;
  // Common terms
  common: {
    viewAll: string;
    loading: string;
    ongoing: string;
    completed: string;
    close: string;
    save: string;
    cancel: string;
  };
  // Categories (used in home feeds & category slider)
  categories: {
    newUpdates: string;
    newUpdatesDesc: string;
    youthBL: string;
    youthBLDesc: string;
    costumeBL: string;
    costumeBLDesc: string;
    series: string;
    seriesDesc: string;
    movies: string;
    moviesDesc: string;
    tvShows: string;
    tvShowsDesc: string;
    thaiBL: string;
    thaiBLDesc: string;
    genres: string;
  };
  // Search
  search: {
    resultsFor: string;
    searchPlaceholder: string;
  };
  // Watch
  watch: {
    episode: string;
    previousEpisode: string;
    nextEpisode: string;
  };
  // Errors
  errors: {
    cannotLoadMovie: string;
    backToHome: string;
  };
  // Navigation & Header
  nav: {
    home: string;
    series: string;
    movies: string;
    tvShows: string;
    aiMovies: string;
    anime: string;
    genres: string;
    countries: string;
    favorites: string;
    history: string;
    sourceCode: string;
    searchPlaceholder: string;
    search: string;
    quickSearch: string;
    quickResults: string;
    noResults: string;
    viewAllResults: string;
    browseByGenre: string;
    browseByCountry: string;
    popularTags: string;
  };
  // Language Switcher
  language: {
    selectLanguage: string;
    currentLanguage: string;
    autoDetected: string;
  };
  // Hero Banner
  hero: {
    topHotBadge: string;
    watchNow: string;
    viewDetail: string;
    addToFavorites: string;
    inFavorites: string;
    saved: string;
    bookmark: string;
    episodes: string;
    views: string;
    rating: string;
    duration: string;
    releaseYear: string;
    country: string;
    status: string;
    nextSlide: string;
    prevSlide: string;
  };
  // Movie Cards & Rows
  card: {
    full: string;
    episode: string;
    onAir: string;
    completed: string;
    updating: string;
    watchNow: string;
    bookmark: string;
    bookmarked: string;
    viewsCount: string;
    country: string;
  };
  // Section Titles
  sections: {
    trendingNow: string;
    trendingDesc: string;
    latestSeries: string;
    latestSeriesDesc: string;
    popularMovies: string;
    popularMoviesDesc: string;
    thaiBL: string;
    thaiBLDesc: string;
    koreanBL: string;
    koreanBLDesc: string;
    chineseBL: string;
    chineseBLDesc: string;
    japaneseBL: string;
    japaneseBLDesc: string;
    taiwanBL: string;
    taiwanBLDesc: string;
    recommended: string;
    recommendedDesc: string;
    viewAll: string;
  };
  // Video Player & Watch View
  player: {
    loadingTitle: string;
    backHome: string;
    nowPlaying: string;
    episode: string;
    prevEpisode: string;
    nextEpisode: string;
    reloadPlayer: string;
    cinemaMode: string;
    cinemaOn: string;
    cinemaOff: string;
    cinemaNotice: string;
    bookmarkMovie: string;
    bookmarkedMovie: string;
    selectServer: string;
    server1: string;
    server2: string;
    server3: string;
    server1Desc: string;
    server2Desc: string;
    server3Desc: string;
    episodesList: string;
    searchEpisodePlaceholder: string;
    episodesCount: string;
    episodeRange: string;
    noEpisodeFound: string;
    noStreamSource: string;
    openInNewTab: string;
    openInNewTabHint: string;
    subtitles: string;
    subtitlesOff: string;
    selectSubtitle: string;
    subtitlesAvailable: string;
    subtitlesNotAvailable: string;
    autoSubSelected: string;
    loadingSource: string;
    reportError: string;
    shareMovie: string;
    copiedLink: string;
  };
  // Movie Details
  details: {
    synopsis: string;
    actors: string;
    director: string;
    genres: string;
    country: string;
    releaseYear: string;
    duration: string;
    type: string;
    status: string;
    views: string;
    tags: string;
    similarMovies: string;
    updatedAt: string;
  };
  // Favorites & History Modals
  modals: {
    favoritesTitle: string;
    favoritesEmpty: string;
    favoritesEmptyDesc: string;
    historyTitle: string;
    historyEmpty: string;
    historyEmptyDesc: string;
    clearHistory: string;
    clearFavorites: string;
    clearConfirm: string;
    deleteItem: string;
    lastWatched: string;
    close: string;
  };
  // Genres
  genres: Record<string, string>;
  // Countries
  countries: Record<string, string>;
  // Types / Classifications
  types: Record<string, string>;
  // Statuses
  statuses: Record<string, string>;
  // Footer
  footer: {
    aboutTitle: string;
    aboutDesc: string;
    quickLinks: string;
    genresTitle: string;
    disclaimer: string;
    rightsReserved: string;
  };
}

export const translations: Record<SupportedLanguage, TranslationDictionary> = {
  vi: {
    brandName: 'BLSUB.top',
    brandSlogan: "thế giới boy's love",
    common: {
      viewAll: 'Xem tất cả',
      loading: 'Đang tải...',
      ongoing: 'Đang chiếu',
      completed: 'Hoàn tất',
      close: 'Đóng',
      save: 'Lưu',
      cancel: 'Hủy',
    },
    categories: {
      newUpdates: 'Phim Mới Cập Nhật',
      newUpdatesDesc: 'Cập nhật liên tục 24/7',
      youthBL: 'Phim Thanh Xuân',
      youthBLDesc: 'Học đường & tuổi trẻ ngọt ngào',
      costumeBL: 'Phim Cổ Trang',
      costumeBLDesc: 'Tiên hiệp & kiếm hiệp đặc sắc',
      series: 'Phim Bộ',
      seriesDesc: 'Các bộ phim dài tập hấp dẫn',
      movies: 'Phim Lẻ',
      moviesDesc: 'Điện ảnh & chiếu rạp cảm động',
      tvShows: 'TV Shows',
      tvShowsDesc: 'Chương trình truyền hình & giải trí',
      thaiBL: 'Phim BL Thái Lan',
      thaiBLDesc: 'Siêu phẩm boy love xứ chùa vàng',
      genres: 'Thể Loại Phim',
    },
    search: {
      resultsFor: 'Kết quả tìm kiếm',
      searchPlaceholder: 'Tìm kiếm phim, diễn viên, quốc gia...',
    },
    watch: {
      episode: 'Tập',
      previousEpisode: 'Tập trước',
      nextEpisode: 'Tập tiếp theo',
    },
    errors: {
      cannotLoadMovie: 'Không thể tải thông tin phim. Vui lòng thử lại!',
      backToHome: 'Quay lại trang chủ',
    },
    nav: {
      home: 'Trang Chủ',
      series: 'Phim Bộ',
      movies: 'Phim Lẻ',
      tvShows: 'TV Shows',
      aiMovies: 'Phim AI',
      anime: 'Anime & Hoạt Hình',
      genres: 'Thể Loại',
      countries: 'Quốc Gia',
      favorites: 'Yêu Thích',
      history: 'Lịch Sử Xem',
      sourceCode: 'Mã Nguồn',
      searchPlaceholder: 'Tìm kiếm phim, diễn viên, quốc gia...',
      search: 'Tìm kiếm',
      quickSearch: 'Tìm nhanh',
      quickResults: 'Gợi ý phim nhanh',
      noResults: 'Không tìm thấy kết quả phù hợp',
      viewAllResults: 'Xem tất cả kết quả',
      browseByGenre: 'Khám phá theo thể loại',
      browseByCountry: 'Khám phá theo quốc gia',
      popularTags: 'Từ khóa phổ biến',
    },
    language: {
      selectLanguage: 'Chọn ngôn ngữ giao diện',
      currentLanguage: 'Ngôn ngữ hiện tại',
      autoDetected: 'Tự động nhận diện',
    },
    hero: {
      topHotBadge: 'TOP PHIM BL HOT TRONG TUẦN',
      watchNow: 'Xem Ngay',
      viewDetail: 'Chi Tiết',
      addToFavorites: 'Lưu Phim',
      inFavorites: 'Đã Lưu',
      saved: 'Đã lưu',
      bookmark: 'Lưu phim',
      episodes: 'Tập',
      views: 'lượt xem',
      rating: 'Đánh giá',
      duration: 'Thời lượng',
      releaseYear: 'Năm',
      country: 'Quốc gia',
      status: 'Trạng thái',
      nextSlide: 'Phim kế tiếp',
      prevSlide: 'Phim trước đó',
    },
    card: {
      full: 'Full',
      episode: 'Tập',
      onAir: 'Đang chiếu',
      completed: 'Hoàn tất',
      updating: 'Đang cập nhật',
      watchNow: 'Xem ngay',
      bookmark: 'Lưu phim',
      bookmarked: 'Đã lưu',
      viewsCount: 'lượt xem',
      country: 'Quốc gia',
    },
    sections: {
      trendingNow: 'Phim Nổi Bật Đang Thịnh Hành',
      trendingDesc: 'Những tựa phim đam mỹ được yêu thích và xem nhiều nhất tuần qua',
      latestSeries: 'Phim Bộ Mới Cập Nhật',
      latestSeriesDesc: 'Tuyển tập các bộ phim truyền hình BL mới nhất liên tục cập nhật',
      popularMovies: 'Phim Lẻ & Chiếu Rạp Đặc Sắc',
      popularMoviesDesc: 'Những tác phẩm điện ảnh boy love cảm động và đặc sắc',
      thaiBL: 'Phim BL Thái Lan Nổi Bật',
      thaiBLDesc: 'Xứ sở chùa vàng với những siêu phẩm học đường & lãng mạn đình đám',
      koreanBL: 'K-BL Hàn Quốc Lãng Mạn',
      koreanBLDesc: 'Những chuyện tình tinh tế, ngọt ngào mang đậm phong cách xứ kim chi',
      chineseBL: 'Đam Mỹ & Huynh Đệ Trung Quốc',
      chineseBLDesc: 'Cổ trang tiên hiệp & tình huynh đệ sâu sắc lay động lòng người',
      japaneseBL: 'J-BL Nhật Bản Sâu Lắng',
      japaneseBLDesc: 'Những thước phim nghệ thuật, lắng đọng và giàu chiều sâu tâm lý',
      taiwanBL: 'BL Đài Loan Cảm Động',
      taiwanBLDesc: 'Dòng phim đam mỹ Đài Loan ngọt ngào, hiện đại và phóng khoáng',
      recommended: 'Đề Xuất Dành Cho Bạn',
      recommendedDesc: 'Tuyển chọn những câu chuyện tình cảm đặc sắc không thể bỏ lỡ',
      viewAll: 'Xem tất cả',
    },
    player: {
      loadingTitle: 'Đang tải thông tin phim...',
      backHome: 'Quay lại trang chủ',
      nowPlaying: 'Đang phát',
      episode: 'Tập',
      prevEpisode: 'Tập trước',
      nextEpisode: 'Tập tiếp theo',
      reloadPlayer: 'Tải lại trình phát',
      cinemaMode: 'Rạp Phim',
      cinemaOn: 'Tắt đèn',
      cinemaOff: 'Bật đèn',
      cinemaNotice: 'Nhấn vào bất kỳ đâu để bật lại đèn giao diện',
      bookmarkMovie: 'Lưu Phim',
      bookmarkedMovie: 'Đã Lưu',
      selectServer: 'CHỌN NGUỒN PHÁT:',
      server1: 'Server 1',
      server2: 'Server 2',
      server3: 'Server 3',
      server1Desc: 'Server tốc độ cao chuẩn HD',
      server2Desc: 'Server mượt mà ổn định',
      server3Desc: 'Server dự phòng chất lượng cao',
      episodesList: 'Danh Sách Tập Phim',
      searchEpisodePlaceholder: 'Tìm số tập (VD: 1, 10, 50)...',
      episodesCount: 'tập',
      episodeRange: 'Tập',
      noEpisodeFound: 'Không tìm thấy tập nào khớp',
      noStreamSource: 'Đang tải hoặc không tìm thấy nguồn phát cho tập này.',
      openInNewTab: '🔗 Mở xem ở tab mới',
      openInNewTabHint: 'Nếu trình duyệt chặn nhúng hoặc tải chậm, hãy mở xem trực tiếp ở tab mới',
      subtitles: 'Phụ Đề (CC)',
      subtitlesOff: 'Tắt phụ đề',
      selectSubtitle: 'Chọn ngôn ngữ phụ đề',
      subtitlesAvailable: 'Danh sách phụ đề có sẵn',
      subtitlesNotAvailable: 'Chưa có phụ đề CC riêng cho phim này (sử dụng phụ đề gốc trong video)',
      autoSubSelected: 'Đã tự động chọn phụ đề khớp với ngôn ngữ của bạn',
      loadingSource: 'Đang kết nối máy chủ phát...',
      reportError: 'Báo lỗi tập này',
      shareMovie: 'Chia sẻ phim',
      copiedLink: 'Đã sao chép liên kết phim vào bộ nhớ tạm!',
    },
    details: {
      synopsis: 'Nội Dung Phim',
      actors: 'Diễn viên',
      director: 'Đạo diễn',
      genres: 'Thể loại',
      country: 'Quốc gia',
      releaseYear: 'Năm phát hành',
      duration: 'Thời lượng',
      type: 'Phân loại',
      status: 'Trạng thái',
      views: 'Lượt xem',
      tags: 'Từ khóa',
      similarMovies: 'Phim Cùng Thể Loại Có Thể Bạn Thích',
      updatedAt: 'Cập nhật',
    },
    modals: {
      favoritesTitle: 'Danh Sách Phim Yêu Thích',
      favoritesEmpty: 'Chưa có phim nào trong danh sách yêu thích',
      favoritesEmptyDesc: 'Nhấn vào biểu tượng Bookmark trên bất kỳ phim nào để lưu lại và theo dõi dễ dàng!',
      historyTitle: 'Lịch Sử Xem Phim Gần Đây',
      historyEmpty: 'Lịch sử xem phim trống',
      historyEmptyDesc: 'Bạn chưa xem phim nào gần đây. Hãy chọn một bộ phim yêu thích để thưởng thức nhé!',
      clearHistory: 'Xóa toàn bộ lịch sử',
      clearFavorites: 'Xóa toàn bộ yêu thích',
      clearConfirm: 'Bạn có chắc chắn muốn xóa không?',
      deleteItem: 'Xóa mục này',
      lastWatched: 'Xem gần nhất',
      close: 'Đóng',
    },
    genres: {
      'tinh-cam': 'Tình Cảm',
      'hoc-duong': 'Học Đường',
      'toi-pham': 'Tội Phạm',
      'hanh-dong': 'Hành Động',
      'hien-dai': 'Hiện Đại',
      'co-trang': 'Cổ Trang',
      'vien-tuong': 'Viễn Tưởng',
      'thanh-xuan': 'Thanh Xuân',
      'bi-an': 'Bí Ẩn',
      'tam-ly': 'Tâm Lý',
      'hai-huoc': 'Hài Hước',
      'dam-my': 'Đam Mỹ',
      'kinh-di': 'Kinh Dị',
      'khoa-hoc': 'Khoa Học',
      'than-thoai': 'Thần Thoại',
      'chinh-kich': 'Chính Kịch',
      'am-nhac': 'Âm Nhạc',
      'gia-dinh': 'Gia Đình',
      'tai-lieu': 'Tài Liệu',
      'chien-tranh': 'Chiến Tranh',
      'the-thao': 'Thể Thao',
      'kinh-dien': 'Kinh Điển',
      'vo-thuat': 'Võ Thuật',
      'phieu-luu': 'Phiêu Lưu',
      'hoat-hinh': 'Hoạt Hình',
    },
    countries: {
      'dai-loan': 'Đài Loan',
      'viet-nam': 'Việt Nam',
      'han-quoc': 'Hàn Quốc',
      'trung-quoc': 'Trung Quốc',
      'thai-lan': 'Thái Lan',
      'nhat-ban': 'Nhật Bản',
      'hong-kong': 'Hồng Kông',
      'quoc-gia-khac': 'Quốc Gia Khác',
      'au-my': 'Âu Mỹ',
      'an-do': 'Ấn Độ',
      'philippines': 'Philippines',
    },
    types: {
      'phim-bo': 'Phim Bộ',
      'phim-le': 'Phim Lẻ',
      'phim-ai': 'Phim AI',
      'tv-shows': 'TV Shows',
      'hoat-hinh': 'Anime & Hoạt Hình',
    },
    statuses: {
      'dang-chieu': 'Đang chiếu',
      'hoan-tat': 'Hoàn tất',
      'dang-cap-nhat': 'Đang cập nhật',
    },
    footer: {
      aboutTitle: 'Về BLSub',
      aboutDesc: 'BLSub (blsub.top) - Nền tảng xem phim Đam mỹ & Boys\' Love trực tuyến chất lượng cao, cập nhật nhanh nhất, hỗ trợ 3 máy chủ Full HD và phụ đề đa ngôn ngữ.',
      quickLinks: 'Liên Kết Nhanh',
      genresTitle: 'Thể Loại Phổ Biến',
      disclaimer: 'Trang web được xây dựng phục vụ cộng đồng yêu phim BL. Toàn bộ nội dung video được nhúng từ các nguồn mở trên internet.',
      rightsReserved: 'Bảo lưu mọi quyền.',
    },
  },

  en: {
    brandName: 'BLSub',
    brandSlogan: "Worldwide Boys' Love Streaming & Multi-language Subs",
    common: {
      viewAll: 'View All',
      loading: 'Loading...',
      ongoing: 'Ongoing',
      completed: 'Completed',
      close: 'Close',
      save: 'Save',
      cancel: 'Cancel',
    },
    categories: {
      newUpdates: 'New Releases',
      newUpdatesDesc: 'Updated constantly 24/7',
      youthBL: 'Youth Romance',
      youthBLDesc: 'Campus & sweet young love',
      costumeBL: 'Historical BL',
      costumeBLDesc: 'Fantasy & martial arts epics',
      series: 'Drama Series',
      seriesDesc: 'Engaging episodic BL dramas',
      movies: 'Feature Movies',
      moviesDesc: 'Touching cinematic masterpieces',
      tvShows: 'TV Shows',
      tvShowsDesc: 'Variety shows & entertainment',
      thaiBL: 'Thai BL',
      thaiBLDesc: 'Hit series from the Kingdom of Thailand',
      genres: 'Movie Genres',
    },
    search: {
      resultsFor: 'Search results for',
      searchPlaceholder: 'Search titles, actors, countries...',
    },
    watch: {
      episode: 'Episode',
      previousEpisode: 'Previous Episode',
      nextEpisode: 'Next Episode',
    },
    errors: {
      cannotLoadMovie: 'Unable to load movie info. Please try again!',
      backToHome: 'Back to Home',
    },
    nav: {
      home: 'Home',
      series: 'Series',
      movies: 'Movies',
      tvShows: 'TV Shows',
      aiMovies: 'AI Series',
      anime: 'Anime & Animation',
      genres: 'Genres',
      countries: 'Countries',
      favorites: 'Favorites',
      history: 'History',
      sourceCode: 'Source Code',
      searchPlaceholder: 'Search titles, actors, countries...',
      search: 'Search',
      quickSearch: 'Quick Search',
      quickResults: 'Quick Recommendations',
      noResults: 'No matching titles found',
      viewAllResults: 'View all results',
      browseByGenre: 'Browse by Genre',
      browseByCountry: 'Browse by Country',
      popularTags: 'Popular Keywords',
    },
    language: {
      selectLanguage: 'Select Interface Language',
      currentLanguage: 'Current Language',
      autoDetected: 'Auto-detected',
    },
    hero: {
      topHotBadge: 'TOP TRENDING BL THIS WEEK',
      watchNow: 'Watch Now',
      viewDetail: 'Details',
      addToFavorites: 'Bookmark',
      inFavorites: 'Saved',
      saved: 'Saved',
      bookmark: 'Bookmark',
      episodes: 'Eps',
      views: 'views',
      rating: 'Rating',
      duration: 'Duration',
      releaseYear: 'Year',
      country: 'Country',
      status: 'Status',
      nextSlide: 'Next Title',
      prevSlide: 'Previous Title',
    },
    card: {
      full: 'Full',
      episode: 'Ep',
      onAir: 'Ongoing',
      completed: 'Completed',
      updating: 'Updating',
      watchNow: 'Watch now',
      bookmark: 'Bookmark',
      bookmarked: 'Saved',
      viewsCount: 'views',
      country: 'Country',
    },
    sections: {
      trendingNow: 'Trending BL Now',
      trendingDesc: 'The most watched and loved Boys Love titles this week',
      latestSeries: 'Latest Series Updates',
      latestSeriesDesc: 'Continuously updated collection of the newest BL dramas',
      popularMovies: 'Feature Films & Cinema',
      popularMoviesDesc: 'Emotional and touching full-length Boys Love cinema',
      thaiBL: 'Featured Thai BL',
      thaiBLDesc: 'Hit university and romance series from the kingdom of Thailand',
      koreanBL: 'Romantic Korean BL',
      koreanBLDesc: 'Delicate, sweet, and atmospheric K-BL romances',
      chineseBL: 'Chinese Danmei & Brotherhood',
      chineseBLDesc: 'Historical fantasy and deep bonds that touch the soul',
      japaneseBL: 'Deep Japanese BL',
      japaneseBLDesc: 'Artistic, subtle, and psychologically rich J-BL narratives',
      taiwanBL: 'Touching Taiwanese BL',
      taiwanBLDesc: 'Modern, liberal, and heartwarming Taiwanese dramas',
      recommended: 'Recommended For You',
      recommendedDesc: 'Handpicked romantic stories you simply cannot miss',
      viewAll: 'View all',
    },
    player: {
      loadingTitle: 'Loading movie details...',
      backHome: 'Back to Home',
      nowPlaying: 'Now Playing',
      episode: 'Episode',
      prevEpisode: 'Previous Ep',
      nextEpisode: 'Next Ep',
      reloadPlayer: 'Reload Player',
      cinemaMode: 'Cinema Mode',
      cinemaOn: 'Lights Off',
      cinemaOff: 'Lights On',
      cinemaNotice: 'Click anywhere to turn lights back on',
      bookmarkMovie: 'Bookmark',
      bookmarkedMovie: 'Saved',
      selectServer: 'SELECT STREAMING SERVER:',
      server1: 'Server 1',
      server2: 'Server 2',
      server3: 'Server 3',
      server1Desc: 'High speed HD stream',
      server2Desc: 'Smooth and stable stream',
      server3Desc: 'High quality backup stream',
      episodesList: 'Episode List',
      searchEpisodePlaceholder: 'Search episode # (e.g. 1, 10, 50)...',
      episodesCount: 'episodes',
      episodeRange: 'Ep',
      noEpisodeFound: 'No matching episodes found',
      noStreamSource: 'Loading or no streaming source found for this episode.',
      openInNewTab: '🔗 Open in New Tab',
      openInNewTabHint: 'If embedded player is blocked or slow, open video directly in a new tab',
      subtitles: 'Subtitles (CC)',
      subtitlesOff: 'Subtitles Off',
      selectSubtitle: 'Select Subtitle Language',
      subtitlesAvailable: 'Available Subtitles',
      subtitlesNotAvailable: 'No separate CC subtitle file available for this title (using hardcoded subs)',
      autoSubSelected: 'Auto-selected subtitle matching your preferred language',
      loadingSource: 'Connecting to streaming server...',
      reportError: 'Report Issue',
      shareMovie: 'Share Title',
      copiedLink: 'Movie link copied to clipboard!',
    },
    details: {
      synopsis: 'Synopsis & Storyline',
      actors: 'Cast & Actors',
      director: 'Director',
      genres: 'Genres',
      country: 'Country',
      releaseYear: 'Release Year',
      duration: 'Duration',
      type: 'Format',
      status: 'Status',
      views: 'Views',
      tags: 'Keywords',
      similarMovies: 'Similar Titles You May Enjoy',
      updatedAt: 'Updated',
    },
    modals: {
      favoritesTitle: 'My Saved Favorites',
      favoritesEmpty: 'No titles in your favorites list',
      favoritesEmptyDesc: 'Click the Bookmark icon on any title to save and follow easily!',
      historyTitle: 'Recent Watch History',
      historyEmpty: 'Watch history is empty',
      historyEmptyDesc: 'You haven’t watched any titles recently. Pick a story and start watching!',
      clearHistory: 'Clear all history',
      clearFavorites: 'Clear all favorites',
      clearConfirm: 'Are you sure you want to clear this list?',
      deleteItem: 'Remove this item',
      lastWatched: 'Last watched',
      close: 'Close',
    },
    genres: {
      'tinh-cam': 'Romance',
      'hoc-duong': 'School / Campus',
      'toi-pham': 'Crime / Investigation',
      'hanh-dong': 'Action',
      'hien-dai': 'Modern / Urban',
      'co-trang': 'Historical / Costume',
      'vien-tuong': 'Sci-Fi / Fantasy',
      'thanh-xuan': 'Youth',
      'bi-an': 'Mystery',
      'tam-ly': 'Psychological / Drama',
      'hai-huoc': 'Comedy',
      'dam-my': 'Boys Love / BL',
      'kinh-di': 'Horror / Thriller',
      'khoa-hoc': 'Science',
      'than-thoai': 'Fantasy / Myth',
      'chinh-kich': 'Drama',
      'am-nhac': 'Music / Idol',
      'gia-dinh': 'Family',
      'tai-lieu': 'Documentary',
      'chien-tranh': 'War',
      'the-thao': 'Sports',
      'kinh-dien': 'Classics',
      'vo-thuat': 'Martial Arts',
      'phieu-luu': 'Adventure',
      'hoat-hinh': 'Anime / Animation',
    },
    countries: {
      'dai-loan': 'Taiwan',
      'viet-nam': 'Vietnam',
      'han-quoc': 'South Korea',
      'trung-quoc': 'China',
      'thai-lan': 'Thailand',
      'nhat-ban': 'Japan',
      'hong-kong': 'Hong Kong',
      'quoc-gia-khac': 'Other Countries',
      'au-my': 'Western / US-UK',
      'an-do': 'India',
      'philippines': 'Philippines',
    },
    types: {
      'phim-bo': 'Drama Series',
      'phim-le': 'Feature Film',
      'phim-ai': 'AI Production',
      'tv-shows': 'TV Shows',
      'hoat-hinh': 'Anime & Animation',
    },
    statuses: {
      'dang-chieu': 'Ongoing',
      'hoan-tat': 'Completed',
      'dang-cap-nhat': 'Updating',
    },
    footer: {
      aboutTitle: 'About BLSub',
      aboutDesc: 'BLSub (blsub.top) - Worldwide Boys\' Love streaming platform featuring multi-language subtitles, 3 HD servers and instant updates.',
      quickLinks: 'Quick Links',
      genresTitle: 'Popular Genres',
      disclaimer: 'Created for the global BL loving community. All video streams are embedded from open web sources.',
      rightsReserved: 'All rights reserved.',
    },
  },

  th: {
    brandName: 'BLSub',
    brandSlogan: 'สตรีมมิ่ง Boys\' Love และคำบรรยายหลายภาษาทั่วโลก',
    common: {
      viewAll: 'ดูทั้งหมด',
      loading: 'กำลังโหลด...',
      ongoing: 'กำลังฉาย',
      completed: 'จบแล้ว',
      close: 'ปิด',
      save: 'บันทึก',
      cancel: 'ยกเลิก',
    },
    categories: {
      newUpdates: 'ซีรีส์มาใหม่',
      newUpdatesDesc: 'อัปเดตต่อเนื่อง 24/7',
      youthBL: 'ซีรีส์วัยรุ่น',
      youthBLDesc: 'ความรักในวัยเรียนหวานซึ้ง',
      costumeBL: 'ซีรีส์ย้อนยุค',
      costumeBLDesc: 'แนวย้อนยุคและกำลังภายใน',
      series: 'ซีรีส์ยาว',
      seriesDesc: 'ซีรีส์ตอนยาวสุดเข้มข้น',
      movies: 'ภาพยนตร์',
      moviesDesc: 'ภาพยนตร์ Boy Love ตราตรึงใจ',
      tvShows: 'ทีวีโชว์',
      tvShowsDesc: 'รายการบันเทิงและวาไรตี้',
      thaiBL: 'ซีรีส์วายไทย',
      thaiBLDesc: 'ผลงานซีรีส์วายยอดนิยมอันดับ 1',
      genres: 'ประเภทภาพยนตร์',
    },
    search: {
      resultsFor: 'ผลการค้นหาสำหรับ',
      searchPlaceholder: 'ค้นหาชื่อเรื่อง, นักแสดง, ประเทศ...',
    },
    watch: {
      episode: 'ตอนที่',
      previousEpisode: 'ตอนก่อนหน้า',
      nextEpisode: 'ตอนถัดไป',
    },
    errors: {
      cannotLoadMovie: 'ไม่สามารถโหลดข้อมูลภาพยนตร์ได้ กรุณาลองใหม่อีกครั้ง!',
      backToHome: 'กลับสู่หน้าแรก',
    },
    nav: {
      home: 'หน้าแรก',
      series: 'ซีรีส์',
      movies: 'ภาพยนตร์',
      tvShows: 'ทีวีโชว์',
      aiMovies: 'ซีรีส์ AI',
      anime: 'อนิเมะ',
      genres: 'ประเภท',
      countries: 'ประเทศ',
      favorites: 'รายการโปรด',
      history: 'ประวัติการรับชม',
      sourceCode: 'ซอร์สโค้ด',
      searchPlaceholder: 'ค้นหาชื่อเรื่อง, นักแสดง, ประเทศ...',
      search: 'ค้นหา',
      quickSearch: 'ค้นหาด่วน',
      quickResults: 'ผลลัพธ์แนะนำ',
      noResults: 'ไม่พบผลลัพธ์ที่ตรงกัน',
      viewAllResults: 'ดูผลการค้นหาทั้งหมด',
      browseByGenre: 'สำรวจตามประเภท',
      browseByCountry: 'สำรวจตามประเทศ',
      popularTags: 'คำค้นหายอดนิยม',
    },
    language: {
      selectLanguage: 'เลือกภาษาการใช้งาน',
      currentLanguage: 'ภาษาปัจจุบัน',
      autoDetected: 'ตรวจจับอัตโนมัติ',
    },
    hero: {
      topHotBadge: 'ซีรีส์วายยอดนิยมประจำสัปดาห์',
      watchNow: 'รับชมเลย',
      viewDetail: 'รายละเอียด',
      addToFavorites: 'บันทึก',
      inFavorites: 'บันทึกแล้ว',
      saved: 'บันทึกแล้ว',
      bookmark: 'บันทึก',
      episodes: 'ตอน',
      views: 'ครั้ง',
      rating: 'คะแนน',
      duration: 'ความยาว',
      releaseYear: 'ปี',
      country: 'ประเทศ',
      status: 'สถานะ',
      nextSlide: 'เรื่องถัดไป',
      prevSlide: 'เรื่องก่อนหน้า',
    },
    card: {
      full: 'จบ',
      episode: 'ตอนที่',
      onAir: 'กำลังฉาย',
      completed: 'จบแล้ว',
      updating: 'กำลังอัปเดต',
      watchNow: 'ดูตอนนี้',
      bookmark: 'บันทึก',
      bookmarked: 'บันทึกแล้ว',
      viewsCount: 'ครั้ง',
      country: 'ประเทศ',
    },
    sections: {
      trendingNow: 'ซีรีส์วายยอดนิยม',
      trendingDesc: 'ซีรีส์วายที่ได้รับความนิยมและมีผู้ชมมากที่สุดในสัปดาห์นี้',
      latestSeries: 'ซีรีส์มาใหม่ล่าสุด',
      latestSeriesDesc: 'คอลเลกชันซีรีส์วายอัปเดตใหม่อย่างต่อเนื่อง',
      popularMovies: 'ภาพยนตร์วายยอดเยี่ยม',
      popularMoviesDesc: 'ภาพยนตร์ Boy Love ซาบซึ้งกินใจ',
      thaiBL: 'ซีรีส์วายไทยยอดนิยม',
      thaiBLDesc: 'ผลงานซีรีส์วายไทยโรแมนติกอันดับหนึ่ง',
      koreanBL: 'K-BL เกาหลีสุดโรแมนติก',
      koreanBLDesc: 'ความรักที่ละเอียดอ่อนและอบอุ่นสไตล์เกาหลี',
      chineseBL: 'ซีรีส์วายจีนและมิตรภาพลูกผู้ชาย',
      chineseBLDesc: 'แนวย้อนยุคและสายสัมพันธ์อันลึกซึ้งตรึงใจ',
      japaneseBL: 'J-BL ญี่ปุ่นสุดลึกซึ้ง',
      japaneseBLDesc: 'เรื่องราวศิลปะที่ลึกซึ้งและน่าประทับใจ',
      taiwanBL: 'ซีรีส์วายไต้หวัน',
      taiwanBLDesc: 'ซีรีส์วายไต้หวันร่วมสมัยและอบอุ่นหัวใจ',
      recommended: 'แนะนำสำหรับคุณ',
      recommendedDesc: 'เรื่องราวความรักสุดพิเศษที่คุณไม่ควรพลาด',
      viewAll: 'ดูทั้งหมด',
    },
    player: {
      loadingTitle: 'กำลังโหลดข้อมูลภาพยนตร์...',
      backHome: 'กลับหน้าแรก',
      nowPlaying: 'กำลังเล่น',
      episode: 'ตอนที่',
      prevEpisode: 'ตอนก่อนหน้า',
      nextEpisode: 'ตอนถัดไป',
      reloadPlayer: 'โหลดเครื่องเล่นใหม่',
      cinemaMode: 'โหมดโรงภาพยนตร์',
      cinemaOn: 'ปิดไฟ',
      cinemaOff: 'เปิดไฟ',
      cinemaNotice: 'คลิกที่ใดก็ได้เพื่อเปิดไฟอีกครั้ง',
      bookmarkMovie: 'บันทึกเรื่องนี้',
      bookmarkedMovie: 'บันทึกแล้ว',
      selectServer: 'เลือกเซิร์ฟเวอร์เล่นวิดีโอ:',
      server1: 'เซิร์ฟเวอร์ 1',
      server2: 'เซิร์ฟเวอร์ 2',
      server3: 'เซิร์ฟเวอร์ 3',
      server1Desc: 'เซิร์ฟเวอร์ความเร็วสูง HD',
      server2Desc: 'เซิร์ฟเวอร์เสถียรและราบรื่น',
      server3Desc: 'เซิร์ฟเวอร์สำรองคุณภาพสูง',
      episodesList: 'รายการตอนทั้งหมด',
      searchEpisodePlaceholder: 'ค้นหาตอนที่ (เช่น 1, 10, 50)...',
      episodesCount: 'ตอน',
      episodeRange: 'ตอน',
      noEpisodeFound: 'ไม่พบตอนที่ค้นหา',
      noStreamSource: 'กำลังโหลดหรือไม่พบแหล่งเล่นสำหรับตอนนี้',
      openInNewTab: '🔗 เปิดดูในแท็บใหม่',
      openInNewTabHint: 'หากเบราว์เซอร์บล็อกการฝัง ให้เปิดเล่นในแท็บใหม่โดยตรง',
      subtitles: 'คำบรรยาย (CC)',
      subtitlesOff: 'ปิดคำบรรยาย',
      selectSubtitle: 'เลือกภาษาคำบรรยาย',
      subtitlesAvailable: 'คำบรรยายที่พร้อมใช้งาน',
      subtitlesNotAvailable: 'ยังไม่มีไฟล์ซับไตเติล CC แยกสำหรับเรื่องนี้ (ใช้ซับในวิดีโอ)',
      autoSubSelected: 'เลือกคำบรรยายตรงกับภาษาของคุณโดยอัตโนมัติ',
      loadingSource: 'กำลังเชื่อมต่อเซิร์ฟเวอร์...',
      reportError: 'แจ้งปัญหา',
      shareMovie: 'แชร์เรื่องนี้',
      copiedLink: 'คัดลอกลิงก์เรียบร้อยแล้ว!',
    },
    details: {
      synopsis: 'เรื่องย่อ',
      actors: 'นักแสดง',
      director: 'ผู้กำกับ',
      genres: 'ประเภท',
      country: 'ประเทศ',
      releaseYear: 'ปีที่ออกอากาศ',
      duration: 'ความยาว',
      type: 'รูปแบบ',
      status: 'สถานะ',
      views: 'ยอดการรับชม',
      tags: 'แท็ก',
      similarMovies: 'เรื่องที่คุณอาจชอบ',
      updatedAt: 'อัปเดต',
    },
    modals: {
      favoritesTitle: 'รายการโปรดของฉัน',
      favoritesEmpty: 'ยังไม่มีรายการโปรด',
      favoritesEmptyDesc: 'คลิกไอคอนบุ๊กมาร์กเพื่อบันทึกเรื่องที่ชื่นชอบ!',
      historyTitle: 'ประวัติการรับชมล่าสุด',
      historyEmpty: 'ไม่มีประวัติการรับชม',
      historyEmptyDesc: 'คุณยังไม่ได้ดูเรื่องใดเลย เลือกเรื่องที่ชอบแล้วเริ่มดูได้เลย!',
      clearHistory: 'ล้างประวัติทั้งหมด',
      clearFavorites: 'ล้างรายการโปรดทั้งหมด',
      clearConfirm: 'คุณแน่ใจหรือไม่ว่าต้องการล้างรายการนี้?',
      deleteItem: 'ลบรายการนี้',
      lastWatched: 'ดูล่าสุดเมื่อ',
      close: 'ปิด',
    },
    genres: {
      'tinh-cam': 'โรแมนติก',
      'hoc-duong': 'วัยเรียน',
      'toi-pham': 'อาชญากรรม',
      'hanh-dong': 'แอคชั่น',
      'hien-dai': 'ยุคปัจจุบัน',
      'co-trang': 'ย้อนยุค',
      'vien-tuong': 'ไซไฟ',
      'thanh-xuan': 'วัยรุ่น',
      'bi-an': 'ลึกลับ',
      'tam-ly': 'จิตวิทยา',
      'hai-huoc': 'คอมเมดี้',
      'dam-my': 'วาย / BL',
      'kinh-di': 'สยองขวัญ',
      'khoa-hoc': 'วิทยาศาสตร์',
      'than-thoai': 'แฟนตาซี',
      'chinh-kich': 'ดราม่า',
      'am-nhac': 'ดนตรี',
      'gia-dinh': 'ครอบครัว',
      'tai-lieu': 'สารคดี',
      'chien-tranh': 'สงคราม',
      'the-thao': 'กีฬา',
      'kinh-dien': 'คลาสสิก',
      'vo-thuat': 'ศิลปะการต่อสู้',
      'phieu-luu': 'ผจญภัย',
      'hoat-hinh': 'อนิเมะ',
    },
    countries: {
      'dai-loan': 'ไต้หวัน',
      'viet-nam': 'เวียดนาม',
      'han-quoc': 'เกาหลีใต้',
      'trung-quoc': 'จีน',
      'thai-lan': 'ไทย',
      'nhat-ban': 'ญี่ปุ่น',
      'hong-kong': 'ฮ่องกง',
      'quoc-gia-khac': 'ประเทศอื่นๆ',
      'au-my': 'ยุโรปและอเมริกา',
      'an-do': 'อินเดีย',
      'philippines': 'ฟิลิปปินส์',
    },
    types: {
      'phim-bo': 'ซีรีส์',
      'phim-le': 'ภาพยนตร์',
      'phim-ai': 'ซีรีส์ AI',
      'tv-shows': 'ทีวีโชว์',
      'hoat-hinh': 'อนิเมะ',
    },
    statuses: {
      'dang-chieu': 'กำลังฉาย',
      'hoan-tat': 'จบแล้ว',
      'dang-cap-nhat': 'กำลังอัปเดต',
    },
    footer: {
      aboutTitle: 'เกี่ยวกับ BLSub',
      aboutDesc: 'BLSub (blsub.top) - แพลตฟอร์มสตรีมมิ่ง Boys\' Love ชั้นนำระดับโลก พร้อมคำบรรยายหลายภาษาและเซิร์ฟเวอร์ Full HD',
      quickLinks: 'ลิงก์ด่วน',
      genresTitle: 'ประเภทยอดนิยม',
      disclaimer: 'สร้างขึ้นเพื่อชุมชนผู้รักซีรีส์วาย วิดีโอทั้งหมดถูกฝังจากแหล่งโอเพนซอร์สบนอินเทอร์เน็ต',
      rightsReserved: 'สงวนลิขสิทธิ์ทั้งหมด',
    },
  },

  ko: {
    brandName: 'BLSub',
    brandSlogan: '글로벌 보이즈 러브 스트리밍 & 다국어 자막',
    common: {
      viewAll: '전체보기',
      loading: '로딩 중...',
      ongoing: '방영중',
      completed: '완결',
      close: '닫기',
      save: '저장',
      cancel: '취소',
    },
    categories: {
      newUpdates: '최신 업데이트',
      newUpdatesDesc: '24시간 상시 업데이트',
      youthBL: '청춘 로맨스',
      youthBLDesc: '달콤한 학원물 & 청춘 스토리',
      costumeBL: '사극 & 무협 BL',
      costumeBLDesc: '시대극 & 선협 판타지 명작',
      series: '드라마 시리즈',
      seriesDesc: '흥미진진한 연속 드라마',
      movies: '단편 및 영화',
      moviesDesc: '감동적인 BL 영화 & 극장판',
      tvShows: 'TV 예능',
      tvShowsDesc: '예능 및 버라이어티 프로그램',
      thaiBL: '태국 인기 BL',
      thaiBLDesc: '태국 최고의 인기 보이즈 러브',
      genres: '장르별 카테고리',
    },
    search: {
      resultsFor: '검색 결과:',
      searchPlaceholder: '작품명, 배우, 국가 검색...',
    },
    watch: {
      episode: '화',
      previousEpisode: '이전 화',
      nextEpisode: '다음 화',
    },
    errors: {
      cannotLoadMovie: '작품 정보를 불러올 수 없습니다. 다시 시도해주세요!',
      backToHome: '홈으로 돌아가기',
    },
    nav: {
      home: '홈',
      series: '시리즈',
      movies: '영화',
      tvShows: 'TV 쇼',
      aiMovies: 'AI 드라마',
      anime: '애니메이션',
      genres: '장르',
      countries: '국가',
      favorites: '즐겨찾기',
      history: '시청 기록',
      sourceCode: '소스 코드',
      searchPlaceholder: '작품명, 배우, 국가 검색...',
      search: '검색',
      quickSearch: '빠른 검색',
      quickResults: '추천 검색 결과',
      noResults: '일치하는 작품이 없습니다',
      viewAllResults: '전체 검색 결과 보기',
      browseByGenre: '장르별 탐색',
      browseByCountry: '국가별 탐색',
      popularTags: '인기 키워드',
    },
    language: {
      selectLanguage: '인터페이스 언어 선택',
      currentLanguage: '현재 언어',
      autoDetected: '자동 감지됨',
    },
    hero: {
      topHotBadge: '이번 주 인기 BL 랭킹',
      watchNow: '지금 시청',
      viewDetail: '상세 정보',
      addToFavorites: '즐겨찾기',
      inFavorites: '저장됨',
      saved: '저장됨',
      bookmark: '즐겨찾기',
      episodes: '화',
      views: '회',
      rating: '평점',
      duration: '러닝타임',
      releaseYear: '개봉년도',
      country: '국가',
      status: '상태',
      nextSlide: '다음 작품',
      prevSlide: '이전 작품',
    },
    card: {
      full: '완결',
      episode: '화',
      onAir: '방영중',
      completed: '완결',
      updating: '업데이트 중',
      watchNow: '바로보기',
      bookmark: '북마크',
      bookmarked: '저장됨',
      viewsCount: '회',
      country: '국가',
    },
    sections: {
      trendingNow: '현재 실시간 인기 BL',
      trendingDesc: '이번 주 가장 많이 시청된 인기 보이즈 러브 작품들',
      latestSeries: '최신 업데이트 시리즈',
      latestSeriesDesc: '지속적으로 업데이트되는 최신 BL 드라마 컬렉션',
      popularMovies: '인기 영화 & 극장판',
      popularMoviesDesc: '감동적이고 완성도 높은 BL 단편 및 장편 영화',
      thaiBL: '태국 BL 인기작',
      thaiBLDesc: '캠퍼스 로맨스와 달콤한 스토리가 가득한 태국 대표작',
      koreanBL: '달콤한 한국 K-BL',
      koreanBLDesc: '섬세한 감정선과 감각적인 영상미의 한국 BL',
      chineseBL: '중국 탐미 & 형제애',
      chineseBLDesc: '깊은 여운과 서사를 담은 선협 및 브로맨스 명작',
      japaneseBL: '깊은 감성의 일본 J-BL',
      japaneseBLDesc: '예술적인 연출과 섬세한 심리 묘사의 일본 명작',
      taiwanBL: '감동적인 대만 BL',
      taiwanBLDesc: '현대적이고 따뜻한 감성의 대만 드라마',
      recommended: '당신을 위한 맞춤 추천',
      recommendedDesc: '놓쳐선 안 될 특별한 감성 로맨스 컬렉션',
      viewAll: '전체보기',
    },
    player: {
      loadingTitle: '작품 정보를 불러오는 중입니다...',
      backHome: '홈으로 돌아가기',
      nowPlaying: '현재 재생 중',
      episode: '화',
      prevEpisode: '이전 화',
      nextEpisode: '다음 화',
      reloadPlayer: '플레이어 새로고침',
      cinemaMode: '영화관 모드',
      cinemaOn: '조명 끄기',
      cinemaOff: '조명 켜기',
      cinemaNotice: '화면 어디든 클릭하면 조명이 다시 켜집니다',
      bookmarkMovie: '즐겨찾기 추가',
      bookmarkedMovie: '저장 완료',
      selectServer: '재생 서버 선택:',
      server1: '서버 1',
      server2: '서버 2',
      server3: '서버 3',
      server1Desc: '초고속 HD 스트리밍',
      server2Desc: '안정적이고 부드러운 재생',
      server3Desc: '고화질 백업 서버',
      episodesList: '회차 목록',
      searchEpisodePlaceholder: '회차 검색 (예: 1, 10, 50)...',
      episodesCount: '개 회차',
      episodeRange: '화',
      noEpisodeFound: '검색된 회차가 없습니다',
      noStreamSource: '영상을 불러오는 중이거나 재생 가능한 소스가 없습니다.',
      openInNewTab: '🔗 새 탭에서 열기',
      openInNewTabHint: '브라우저에서 영상이 차단되거나 느릴 경우 새 탭에서 직접 감상하세요',
      subtitles: '자막 (CC)',
      subtitlesOff: '자막 끄기',
      selectSubtitle: '자막 언어 선택',
      subtitlesAvailable: '사용 가능한 자막 목록',
      subtitlesNotAvailable: '별도 CC 자막 파일이 없습니다 (영상 내 자체 자막 이용)',
      autoSubSelected: '사용자 언어에 맞춰 자막이 자동 선택되었습니다',
      loadingSource: '서버에 연결 중입니다...',
      reportError: '오류 신고',
      shareMovie: '작품 공유하기',
      copiedLink: '작품 링크가 클립보드에 복사되었습니다!',
    },
    details: {
      synopsis: '줄거리 및 작품 소개',
      actors: '출연진',
      director: '감독',
      genres: '장르',
      country: '국가',
      releaseYear: '출시연도',
      duration: '상영시간',
      type: '구분',
      status: '방영상태',
      views: '조회수',
      tags: '태그',
      similarMovies: '추천 유사 작품',
      updatedAt: '업데이트',
    },
    modals: {
      favoritesTitle: '내가 찜한 작품 목록',
      favoritesEmpty: '즐겨찾기에 담긴 작품이 없습니다',
      favoritesEmptyDesc: '작품의 북마크 아이콘을 클릭하여 나만의 목록을 만드세요!',
      historyTitle: '최근 시청한 작품',
      historyEmpty: '시청 기록이 비어 있습니다',
      historyEmptyDesc: '최근 시청한 작품이 없습니다. 마음에 드는 작품을 감상해보세요!',
      clearHistory: '시청 기록 전체 삭제',
      clearFavorites: '즐겨찾기 전체 삭제',
      clearConfirm: '목록을 정말로 삭제하시겠습니까?',
      deleteItem: '항목 삭제',
      lastWatched: '최근 시청',
      close: '닫기',
    },
    genres: {
      'tinh-cam': '로맨스',
      'hoc-duong': '학원물',
      'toi-pham': '범죄 / 수사',
      'hanh-dong': '액션',
      'hien-dai': '현대극',
      'co-trang': '시대극 / 사극',
      'vien-tuong': 'SF / 판타지',
      'thanh-xuan': '청춘',
      'bi-an': '미스터리',
      'tam-ly': '심리 / 드라마',
      'hai-huoc': '코미디',
      'dam-my': 'BL / 보이즈 러브',
      'kinh-di': '공포 / 스릴러',
      'khoa-hoc': '과학',
      'than-thoai': '신화',
      'chinh-kich': '드라마',
      'am-nhac': '음악 / 아이돌',
      'gia-dinh': '가족',
      'tai-lieu': '다큐멘터리',
      'chien-tranh': '전쟁',
      'the-thao': '스포츠',
      'kinh-dien': '클래식',
      'vo-thuat': '무협',
      'phieu-luu': '모험',
      'hoat-hinh': '애니메이션',
    },
    countries: {
      'dai-loan': '대만',
      'viet-nam': '베트남',
      'han-quoc': '대한민국',
      'trung-quoc': '중국',
      'thai-lan': '태국',
      'nhat-ban': '일본',
      'hong-kong': '홍콩',
      'quoc-gia-khac': '기타 국가',
      'au-my': '미국 & 유럽',
      'an-do': '인도',
      'philippines': '필리핀',
    },
    types: {
      'phim-bo': '드라마 시리즈',
      'phim-le': '단편 / 영화',
      'phim-ai': 'AI 드라마',
      'tv-shows': 'TV 예능',
      'hoat-hinh': '애니메이션',
    },
    statuses: {
      'dang-chieu': '방영중',
      'hoan-tat': '완결',
      'dang-cap-nhat': '업데이트 중',
    },
    footer: {
      aboutTitle: 'BLSub 소개',
      aboutDesc: 'BLSub (blsub.top) - 다국어 자막과 3개의 Full HD 서버를 지원하는 글로벌 보이즈 러브(BL) 스트리밍 플랫폼',
      quickLinks: '바로가기',
      genresTitle: '인기 장르',
      disclaimer: '전 세계 BL 팬들을 위해 제작되었습니다. 모든 영상 스트림은 공개 웹 소스에서 임베드됩니다.',
      rightsReserved: 'All rights reserved.',
    },
  },

  ja: {
    brandName: 'BLSub',
    brandSlogan: '世界中のボーイズラブ配信＆多言語字幕',
    common: {
      viewAll: 'すべて見る',
      loading: '読み込み中...',
      ongoing: '配信中',
      completed: '完結',
      close: '閉じる',
      save: '保存',
      cancel: 'キャンセル',
    },
    categories: {
      newUpdates: '最新アップデート',
      newUpdatesDesc: '24時間常時更新',
      youthBL: '青春ロマンス',
      youthBLDesc: '甘い学園生活と青春ストーリー',
      costumeBL: '時代劇・古装BL',
      costumeBLDesc: '仙侠・ファンタジー・時代劇名作',
      series: '連続ドラマ',
      seriesDesc: '見ごたえある長編シリーズ',
      movies: '映画・単発',
      moviesDesc: '感動のBL映画＆劇場版',
      tvShows: 'TV番組',
      tvShowsDesc: 'バラエティ＆エンタメ番組',
      thaiBL: 'タイBL傑作',
      thaiBLDesc: '大人気のタイBL作品',
      genres: 'ジャンル別一覧',
    },
    search: {
      resultsFor: '検索結果:',
      searchPlaceholder: 'タイトル、俳優、制作国を検索...',
    },
    watch: {
      episode: '話',
      previousEpisode: '前の話',
      nextEpisode: '次の話',
    },
    errors: {
      cannotLoadMovie: '作品情報を読み込めませんでした。もう一度お試しください。',
      backToHome: 'ホームに戻る',
    },
    nav: {
      home: 'ホーム',
      series: '連続ドラマ',
      movies: '映画',
      tvShows: 'TV番組',
      aiMovies: 'AIドラマ',
      anime: 'アニメ',
      genres: 'ジャンル',
      countries: '制作国',
      favorites: 'お気に入り',
      history: '視聴履歴',
      sourceCode: 'ソースコード',
      searchPlaceholder: 'タイトル、俳優、制作国を検索...',
      search: '検索',
      quickSearch: 'クイック検索',
      quickResults: 'おすすめ作品',
      noResults: '該当する作品が見つかりません',
      viewAllResults: 'すべての検索結果を見る',
      browseByGenre: 'ジャンルから探す',
      browseByCountry: '制作国から探す',
      popularTags: '人気キーワード',
    },
    language: {
      selectLanguage: '表示言語を選択',
      currentLanguage: '現在の言語',
      autoDetected: '自動検出',
    },
    hero: {
      topHotBadge: '今週の注目人気BLランキング',
      watchNow: '今すぐ視聴',
      viewDetail: '詳細情報',
      addToFavorites: '保存する',
      inFavorites: '保存済み',
      saved: '保存済み',
      bookmark: '保存する',
      episodes: '話',
      views: '回再生',
      rating: '評価',
      duration: '再生時間',
      releaseYear: '公開年',
      country: '制作国',
      status: '配信状況',
      nextSlide: '次の作品',
      prevSlide: '前の作品',
    },
    card: {
      full: '完結',
      episode: '第',
      onAir: '配信中',
      completed: '全話完結',
      updating: '更新中',
      watchNow: '今すぐ見る',
      bookmark: 'お気に入り',
      bookmarked: '保存済み',
      viewsCount: '回',
      country: '国',
    },
    sections: {
      trendingNow: '今話題のBL作品',
      trendingDesc: '今週最も注目され視聴されているボーイズラブ作品',
      latestSeries: '最新ドラマシリーズ',
      latestSeriesDesc: '随時更新される最新のアジアンBLドラマコレクション',
      popularMovies: '映画＆劇場版名作',
      popularMoviesDesc: '心揺さぶる感動のボーイズラブ映画',
      thaiBL: 'タイBL傑作選',
      thaiBLDesc: '王道学園ものから甘いロマンスまで大人気のタイBL',
      koreanBL: 'ロマンチックな韓国K-BL',
      koreanBLDesc: '繊細な心理描写と美しい映像美の韓国BL作品',
      chineseBL: '中国耽美＆ブロマンス',
      chineseBLDesc: '壮大な仙侠世界と深い絆が心を打つ名作選',
      japaneseBL: '心に響く日本のJ-BL',
      japaneseBLDesc: '芸術的で情感豊かな日本のボーイズラブドラマ',
      taiwanBL: '感動の台湾BL',
      taiwanBLDesc: 'モダンで爽やかな感動を届ける台湾ドラマ',
      recommended: 'あなたへのおすすめ',
      recommendedDesc: '今観るべき厳選ロマンスストーリー',
      viewAll: 'すべて見る',
    },
    player: {
      loadingTitle: '作品情報を読み込んでいます...',
      backHome: 'ホームに戻る',
      nowPlaying: '再生中',
      episode: '話',
      prevEpisode: '前の話',
      nextEpisode: '次の話',
      reloadPlayer: 'プレーヤーを再読み込み',
      cinemaMode: 'シアターモード',
      cinemaOn: '消灯',
      cinemaOff: '点灯',
      cinemaNotice: '画面のどこかをクリックすると照明が戻ります',
      bookmarkMovie: 'お気に入りに保存',
      bookmarkedMovie: '保存済み',
      selectServer: '再生サーバーを選択:',
      server1: 'サーバー 1',
      server2: 'サーバー 2',
      server3: 'サーバー 3',
      server1Desc: '高速HDストリーミング',
      server2Desc: '安定したスムーズな再生',
      server3Desc: '高画質バックアップサーバー',
      episodesList: 'エピソード一覧',
      searchEpisodePlaceholder: '話数を検索 (例: 1, 10, 50)...',
      episodesCount: '話',
      episodeRange: '話',
      noEpisodeFound: '一致するエピソードが見つかりません',
      noStreamSource: '読み込み中または再生ソースが見つかりません。',
      openInNewTab: '🔗 新しいタブで開く',
      openInNewTabHint: '埋め込み再生がブロックされる場合は新しいタブで直接ご覧ください',
      subtitles: '字幕 (CC)',
      subtitlesOff: '字幕をオフ',
      selectSubtitle: '字幕言語を選択',
      subtitlesAvailable: '利用可能な字幕一覧',
      subtitlesNotAvailable: '個別CC字幕ファイルはありません（動画内字幕をご利用ください）',
      autoSubSelected: '言語設定に合わせて字幕が自動選択されました',
      loadingSource: 'ストリーミングサーバーに接続中...',
      reportError: '問題を報告',
      shareMovie: '作品をシェア',
      copiedLink: '作品のリンクをクリップボードにコピーしました！',
    },
    details: {
      synopsis: 'あらすじ・ストーリー',
      actors: 'キャスト・出演者',
      director: '監督',
      genres: 'ジャンル',
      country: '制作国',
      releaseYear: '公開年',
      duration: '再生時間',
      type: '区分',
      status: '配信状況',
      views: '視聴回数',
      tags: 'タグ',
      similarMovies: 'おすすめの関連作品',
      updatedAt: '更新日',
    },
    modals: {
      favoritesTitle: 'お気に入り作品一覧',
      favoritesEmpty: 'お気に入りに登録された作品はありません',
      favoritesEmptyDesc: '作品のブックマークアイコンをクリックして簡単に保存できます！',
      historyTitle: '最近の視聴履歴',
      historyEmpty: '視聴履歴はありません',
      historyEmptyDesc: '最近視聴した作品がありません。気になる作品を再生してみましょう！',
      clearHistory: '履歴をすべて消去',
      clearFavorites: 'お気に入りをすべて消去',
      clearConfirm: '本当にリストをクリアしますか？',
      deleteItem: '削除',
      lastWatched: '最終視聴',
      close: '閉じる',
    },
    genres: {
      'tinh-cam': 'ロマンス / 恋愛',
      'hoc-duong': '学園 / 青春',
      'toi-pham': '犯罪 / 刑事',
      'hanh-dong': 'アクション',
      'hien-dai': '現代劇',
      'co-trang': '時代劇 / 古装',
      'vien-tuong': 'SF / ファンタジー',
      'thanh-xuan': '青春',
      'bi-an': 'ミステリー',
      'tam-ly': 'ヒューマンドラマ',
      'hai-huoc': 'コメディ',
      'dam-my': 'BL / ボーイズラブ',
      'kinh-di': 'ホラー / スリラー',
      'khoa-hoc': '科学',
      'than-thoai': '神話',
      'chinh-kich': 'ドラマ',
      'am-nhac': '音楽 / アイドル',
      'gia-dinh': 'ファミリー',
      'tai-lieu': 'ドキュメンタリー',
      'chien-tranh': '戦争',
      'the-thao': 'スポーツ',
      'kinh-dien': '名作・クラシック',
      'vo-thuat': '武術',
      'phieu-luu': 'アドベンチャー',
      'hoat-hinh': 'アニメ',
    },
    countries: {
      'dai-loan': '台湾',
      'viet-nam': 'ベトナム',
      'han-quoc': '韓国',
      'trung-quoc': '中国',
      'thai-lan': 'タイ',
      'nhat-ban': '日本',
      'hong-kong': '香港',
      'quoc-gia-khac': 'その他の国',
      'au-my': '欧米・洋画',
      'an-do': 'インド',
      'philippines': 'フィリピン',
    },
    types: {
      'phim-bo': '連続ドラマ',
      'phim-le': '映画 / 単発',
      'phim-ai': 'AIドラマ',
      'tv-shows': 'TV番組',
      'hoat-hinh': 'アニメ',
    },
    statuses: {
      'dang-chieu': '配信中',
      'hoan-tat': '完結',
      'dang-cap-nhat': '更新中',
    },
    footer: {
      aboutTitle: 'BLSub について',
      aboutDesc: 'BLSub (blsub.top) - 多言語字幕と3つのFull HDサーバーに対応した世界中のボーイズラブ配信プラットフォーム',
      quickLinks: 'クイックリンク',
      genresTitle: '人気ジャンル',
      disclaimer: '世界中のBLファンコミュニティのために運営されています。すべての動画は外部公開ソースより埋め込まれています。',
      rightsReserved: '無断転載を禁じます。',
    },
  },

  zh: {
    brandName: 'BLSub',
    brandSlogan: '全球耽美影视与多语言字幕平台',
    common: {
      viewAll: '查看全部',
      loading: '加载中...',
      ongoing: '连载中',
      completed: '已完结',
      close: '关闭',
      save: '保存',
      cancel: '取消',
    },
    categories: {
      newUpdates: '最新更新',
      newUpdatesDesc: '全天候24小时同步更新',
      youthBL: '青春校园',
      youthBLDesc: '甜美青涩的校园爱恋',
      costumeBL: '古风武侠',
      costumeBLDesc: '古装仙侠与经典武侠',
      series: '连续剧集',
      seriesDesc: '扣人心弦的长篇连续剧',
      movies: '单本电影',
      moviesDesc: '感人至深的耽美电影长片',
      tvShows: '综艺节目',
      tvShowsDesc: '真人秀与精彩娱乐综艺',
      thaiBL: '热门泰剧',
      thaiBLDesc: '风靡全球的泰国现象级耽美',
      genres: '分类题材',
    },
    search: {
      resultsFor: '搜索结果：',
      searchPlaceholder: '搜索片名、演员、地区...',
    },
    watch: {
      episode: '集',
      previousEpisode: '上一集',
      nextEpisode: '下一集',
    },
    errors: {
      cannotLoadMovie: '无法加载影片详情，请重试！',
      backToHome: '返回主页',
    },
    nav: {
      home: '首页',
      series: '连续剧',
      movies: '电影',
      tvShows: '综艺节目',
      aiMovies: 'AI短剧',
      anime: '动漫动画',
      genres: '分类题材',
      countries: '制片地区',
      favorites: '我的收藏',
      history: '播放历史',
      sourceCode: '源码展示',
      searchPlaceholder: '搜索片名、演员、地区...',
      search: '搜索',
      quickSearch: '快速检索',
      quickResults: '推荐片单',
      noResults: '未找到相关影视内容',
      viewAllResults: '查看全部搜索结果',
      browseByGenre: '按题材浏览',
      browseByCountry: '按地区浏览',
      popularTags: '热门关键词',
    },
    language: {
      selectLanguage: '选择界面语言',
      currentLanguage: '当前语言',
      autoDetected: '已自动识别',
    },
    hero: {
      topHotBadge: '本周热播耽美榜 TOP',
      watchNow: '立即播放',
      viewDetail: '详情信息',
      addToFavorites: '加入收藏',
      inFavorites: '已收藏',
      saved: '已收藏',
      bookmark: '加入收藏',
      episodes: '集',
      views: '次播放',
      rating: '评分',
      duration: '片长',
      releaseYear: '上映年份',
      country: '制片地区',
      status: '连载状态',
      nextSlide: '下一部',
      prevSlide: '上一部',
    },
    card: {
      full: '完结',
      episode: '第',
      onAir: '连载中',
      completed: '全剧完结',
      updating: '更新中',
      watchNow: '立即观看',
      bookmark: '收藏',
      bookmarked: '已收藏',
      viewsCount: '次播放',
      country: '地区',
    },
    sections: {
      trendingNow: '实时热门热播榜',
      trendingDesc: '本周最受观众喜爱与热播的 Boys Love 耽美佳作',
      latestSeries: '最新连载剧集',
      latestSeriesDesc: '持续同步更新的最新亚洲同性题材连续剧',
      popularMovies: '精选电影长片',
      popularMoviesDesc: '触动心灵的耽美爱情电影与剧场版',
      thaiBL: '热门泰国腐剧',
      thaiBLDesc: '浪漫校园与唯美都市恋情的泰国现象级爆款',
      koreanBL: '浪漫韩国 K-BL',
      koreanBLDesc: '细腻情感与唯美画风的韩国耽美恋曲',
      chineseBL: '华语耽美与兄弟深情',
      chineseBLDesc: '仙侠古风与深沉挚友羁绊的感人篇章',
      japaneseBL: '深情日本 J-BL',
      japaneseBLDesc: '富有艺术感与细腻心理描摹的经典日剧',
      taiwanBL: '感动台湾 BL',
      taiwanBLDesc: '温暖清新与现代自由气息的台湾剧集',
      recommended: '为您专属推荐',
      recommendedDesc: '不可错过的精选高口碑浪漫故事',
      viewAll: '查看全部',
    },
    player: {
      loadingTitle: '正在加载影视详情...',
      backHome: '返回主页',
      nowPlaying: '正在播放',
      episode: '集',
      prevEpisode: '上一集',
      nextEpisode: '下一集',
      reloadPlayer: '刷新播放器',
      cinemaMode: '影院模式',
      cinemaOn: '关灯',
      cinemaOff: '开灯',
      cinemaNotice: '点击任意空白处即可重新开灯',
      bookmarkMovie: '收藏影片',
      bookmarkedMovie: '已收藏',
      selectServer: '选择播放线路:',
      server1: '线路 1',
      server2: '线路 2',
      server3: '线路 3',
      server1Desc: '高速高清主线路',
      server2Desc: '流畅稳定备用线路',
      server3Desc: '高画质备选线路',
      episodesList: '选集列表',
      searchEpisodePlaceholder: '搜索集数 (例如: 1, 10, 50)...',
      episodesCount: '集',
      episodeRange: '集',
      noEpisodeFound: '未找到匹配集数',
      noStreamSource: '正在加载或暂未找到本集播放源。',
      openInNewTab: '🔗 新标签页打开播放',
      openInNewTabHint: '若浏览器拦截嵌入或加载缓慢，可直接在新标签页中打开播放',
      subtitles: '多语字幕 (CC)',
      subtitlesOff: '关闭字幕',
      selectSubtitle: '选择字幕语言',
      subtitlesAvailable: '可选字幕列表',
      subtitlesNotAvailable: '暂无独立 CC 外挂字幕（使用视频内置压制字幕）',
      autoSubSelected: '已根据您的语言环境自动匹配最佳字幕',
      loadingSource: '正在连接播放服务器...',
      reportError: '报错反馈',
      shareMovie: '分享影片',
      copiedLink: '影片链接已成功复制到剪贴板！',
    },
    details: {
      synopsis: '剧情简介',
      actors: '主演阵容',
      director: '导演',
      genres: '分类题材',
      country: '制片地区',
      releaseYear: '发行年份',
      duration: '单集时长',
      type: '类型',
      status: '连载状态',
      views: '播放次数',
      tags: '关键词标签',
      similarMovies: '猜你喜欢 / 同类推荐',
      updatedAt: '更新时间',
    },
    modals: {
      favoritesTitle: '我的收藏夹',
      favoritesEmpty: '收藏夹暂无影片',
      favoritesEmptyDesc: '点击任意影片上的收藏图标，即可轻松追踪追剧！',
      historyTitle: '最近观看历史',
      historyEmpty: '暂无播放记录',
      historyEmptyDesc: '您最近还没有观看过任何影片，快去挑选一部心仪的作品吧！',
      clearHistory: '清空全部历史',
      clearFavorites: '清空全部收藏',
      clearConfirm: '确定要清空此列表吗？',
      deleteItem: '删除此项',
      lastWatched: '上次观看',
      close: '关闭',
    },
    genres: {
      'tinh-cam': '爱情 / 浪漫',
      'hoc-duong': '校园 / 青春',
      'toi-pham': '犯罪 / 破案',
      'hanh-dong': '动作 / 热血',
      'hien-dai': '现代 / 都市',
      'co-trang': '古装 / 仙侠',
      'vien-tuong': '科幻 / 奇幻',
      'thanh-xuan': '青春',
      'bi-an': '悬疑 / 推理',
      'tam-ly': '心理 / 剧情',
      'hai-huoc': '喜剧 / 搞笑',
      'dam-my': '耽美 / 同志',
      'kinh-di': '恐怖 / 惊悚',
      'khoa-hoc': '科学',
      'than-thoai': '神话',
      'chinh-kich': '正剧',
      'am-nhac': '音乐 / 偶像',
      'gia-dinh': '家庭 / 亲情',
      'tai-lieu': '纪录片',
      'chien-tranh': '战争',
      'the-thao': '竞技 / 体育',
      'kinh-dien': '经典名作',
      'vo-thuat': '武侠',
      'phieu-luu': '冒险',
      'hoat-hinh': '动漫 / 动画',
    },
    countries: {
      'dai-loan': '中国台湾',
      'viet-nam': '越南',
      'han-quoc': '韩国',
      'trung-quoc': '中国大陆',
      'thai-lan': '泰国',
      'nhat-ban': '日本',
      'hong-kong': '中国香港',
      'quoc-gia-khac': '其他国家',
      'au-my': '欧美 / 国际',
      'an-do': '印度',
      'philippines': '菲律宾',
    },
    types: {
      'phim-bo': '连续剧集',
      'phim-le': '单本电影',
      'phim-ai': 'AI 创作剧',
      'tv-shows': '综艺节目',
      'hoat-hinh': '动漫动画',
    },
    statuses: {
      'dang-chieu': '连载中',
      'hoan-tat': '已完结',
      'dang-cap-nhat': '更新中',
    },
    footer: {
      aboutTitle: '关于 BLSub',
      aboutDesc: 'BLSub (blsub.top) - 全球高品质耽美影视流媒体平台，提供多语种外挂字幕与3条全高清极速播放线路。',
      quickLinks: '快速链接',
      genresTitle: '热门题材',
      disclaimer: '专为全球耽美剧迷打造，所有视频内容均引用自互联网公开开放网络。',
      rightsReserved: '版权所有。',
    },
  },
};

/**
 * Auto detects language from browser navigator or stored preference
 */
export function detectInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem('blsub_user_lang') || localStorage.getItem('phimbl_user_lang');
    if (saved && ['vi', 'en', 'th', 'ko', 'ja', 'zh'].includes(saved)) {
      return saved as SupportedLanguage;
    }

    if (typeof navigator !== 'undefined') {
      const browserLang = (navigator.language || (navigator.languages && navigator.languages[0]) || '').toLowerCase();
      if (browserLang.startsWith('vi')) return 'vi';
      if (browserLang.startsWith('th')) return 'th';
      if (browserLang.startsWith('ko')) return 'ko';
      if (browserLang.startsWith('ja')) return 'ja';
      if (browserLang.startsWith('zh')) return 'zh';
      if (browserLang.startsWith('en')) return 'en';
    }
  } catch {
    // fallback
  }
  return 'vi';
}
