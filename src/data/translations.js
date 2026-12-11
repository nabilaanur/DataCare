export const translations = {
  id: {
    documentTitle: 'DataCare — Data Quality & Business Impact',
    sidebarAriaLabel: 'Navigasi Workspace DataCare',
    brandHomeAriaLabel: 'DataCare — Kembali ke Beranda',
    brandSubtitle: 'Data Quality & Business Impact',
    statusBadge: 'READY • CSV / EXCEL',
    profile: {
      greetingPrefix: 'Hi,',
      guestName: 'Guest',
      setNameCta: 'Atur Nama',
      editProfileAriaLabel: 'Atur atau edit profil lokal',
      modalTitle: 'Profil Lokal',
      modalSubtitle: 'Tersimpan otomatis di browser Anda, tanpa perlu login.',
      closeAriaLabel: 'Tutup pengaturan profil',
      nameLabel: 'Nama Panggilan / Lengkap',
      namePlaceholder: 'e.g. Cahaya Bunga',
      roleLabel: 'Peran / Jabatan (Opsional)',
      rolePlaceholder: 'Contoh: Data Analyst, Operations, HR Admin',
      saveButton: 'Simpan',
      cancelButton: 'Batal',
      resetButton: 'Hapus / Reset Profil',
      logoutButton: 'Keluar',
    },
    auth: {
      heroHeadline: 'Audit Kualitas Data & Mini-BI Instan di Browser',
      heroDescription:
        'Deteksi anomali CSV/Excel secara otomatis, bersihkan data dalam 1 klik, estimasi dampak bisnisnya, lalu ubah menjadi grafik siap presentasi.',
      heroHighlights: [
        'Validasi QC otomatis dengan Data Health Score & patokan ≥ 90%',
        'Business Impact Estimator & QC Audit Trail (Before vs After)',
        'Mini-BI Dashboard interaktif + Export data bersih CSV & Excel',
      ],
      localPrivacyBadge: '100% Client-Side • Data Aman di Browser Anda',
      loginTab: 'Masuk',
      registerTab: 'Daftar',
      loginTitle: 'Masuk ke DataCare',
      loginSubtitle:
        'Gunakan akun lokal yang pernah Anda daftarkan di browser ini.',
      registerTitle: 'Buat Akun Lokal',
      registerSubtitle:
        'Simpan nama & akses workspace DataCare Anda langsung di browser.',
      nameLabel: 'Nama Lengkap',
      namePlaceholder: 'e.g. Cahaya Bunga',
      emailLabel: 'Email',
      emailPlaceholder: 'nama@gmail.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Minimal 6 karakter',
      passwordHint: 'Minimal 6 karakter',
      showPasswordAria: 'Tampilkan password',
      hidePasswordAria: 'Sembunyikan password',
      loginSubmitButton: 'Masuk',
      registerSubmitButton: 'Buat Akun',
      orDivider: 'atau',
      demoButton: 'Coba Langsung (Mode Demo)',
      demoHint: 'Langsung masuk ke workspace tanpa membuat akun.',
      demoBadge: 'Mode Demo',
      logoutButton: 'Keluar',
      logoutAriaLabel: 'Keluar dari sesi DataCare',
      switchToRegisterPrompt: 'Belum punya akun?',
      switchToRegisterAction: 'Daftar sekarang',
      switchToLoginPrompt: 'Sudah punya akun?',
      switchToLoginAction: 'Masuk di sini',
      errors: {
        nameRequired: 'Harap isi nama lengkap Anda terlebih dahulu.',
        invalidEmail: 'Format email tidak valid. Contoh: nama@gmail.com.',
        passwordTooShort: 'Password harus terdiri dari minimal 6 karakter.',
        emailAlreadyExists:
          'Email ini sudah terdaftar di browser ini. Silakan masuk menggunakan tab Masuk.',
        invalidCredentials:
          'Email atau password tidak cocok. Periksa kembali atau gunakan Mode Demo.',
      },
      demo: {
        bannerBadge: 'Mode Demo',
        bannerQuota:
          'Sisa kuota: Auto-Fix ({autoFix}/1) · Unduh Hasil ({download}/1) · Daftar/Masuk untuk kuota tak terbatas',
        bannerCta: 'Masuk / Daftar',
        modalTitle: 'Sesi Demo Selesai!',
        modalDescCompleted:
          'Kamu sudah mencoba Auto-Fix dan mengunduh hasil. Daftar akun gratis sekarang untuk akses tanpa batas dan simpan riwayat pekerjaan hingga 30 hari.',
        modalDescAutoFix:
          'Kuota 1x 1-Click Auto-Fix di Mode Demo sudah terpakai. Daftar akun gratis sekarang untuk akses tanpa batas dan simpan riwayat pekerjaan hingga 30 hari.',
        modalDescDownload:
          'Kuota 1x Unduh / Export Hasil di Mode Demo sudah terpakai. Daftar akun gratis sekarang untuk akses tanpa batas dan simpan riwayat pekerjaan hingga 30 hari.',
        quotaAutoFixLabel: 'Auto-Fix',
        quotaDownloadLabel: 'Unduh Hasil',
        quotaHistoryLabel: 'Riwayat 30 Hari',
        quotaLockedValue: 'Terkunci',
        modalPrimaryCta: 'Masuk / Daftar Sekarang',
        modalCloseButton: 'Tutup',
        historyLockedTitle: 'Riwayat 30 Hari Nonaktif di Mode Demo',
        historyLockedDesc:
          'Masuk atau daftar akun gratis untuk mengaktifkan penyimpanan otomatis hingga 10 sesi terbaru selama 30 hari.',
      },
    },
    history: {
      buttonLabel: 'Riwayat',
      openAriaLabel: 'Buka Riwayat Pekerjaan',
      modalTitle: 'Riwayat Pekerjaan',
      modalSubtitle:
        'Menyimpan maksimal 10 sesi terbaru hingga 30 hari di browser ini.',
      closeAriaLabel: 'Tutup Riwayat Pekerjaan',
      autoSavedLabel: 'Tersimpan otomatis',
      savingLabel: 'Menyimpan...',
      saveNowButton: 'Simpan',
      saveNowTitle: 'Simpan sesi sekarang ke Riwayat Pekerjaan',
      recentHeading: 'Lanjutkan Pekerjaan Terakhir',
      recentSubtitle:
        'Sesi terbaru yang tersimpan otomatis (maksimal 10 sesi · masa simpan 30 hari).',
      viewAllButton: 'Lihat Semua ({count})',
      activeSessionBadge: 'Sedang Dibuka',
      rowsCount: '{count} baris',
      remainingDays: 'Tersisa {days} hari',
      auditChangesPill: '{count} perubahan',
      customChartsPill: '{count} grafik custom',
      openButton: 'Buka / Lanjutkan',
      deleteAriaLabel: 'Hapus sesi ini dari riwayat',
      deleteButton: 'Hapus',
      clearAllButton: 'Hapus Semua Riwayat',
      clearConfirmMessage: 'Hapus seluruh riwayat pekerjaan tersimpan?',
      clearConfirmYes: 'Ya, Hapus Semua',
      clearConfirmCancel: 'Batal',
      emptyTitle: 'Belum ada riwayat pekerjaan',
      emptyMessage:
        'Unggah file CSV/Excel atau buka preset untuk mulai bekerja. Progres pembersihan dan grafik akan tersimpan otomatis selama 30 hari.',
    },
    presetsHeading: 'Preset Dataset Cepat',
    activePresetBadge: 'Aktif',
    sidebarFooter: '100% Lokal di Browser • Tanpa Server',
    workspaceEyebrow:
      'OPS WORKSPACE · DATA QUALITY CONTROL & MINI-BI DASHBOARD',
    languageSwitcherLabel: 'Pilih bahasa antarmuka',
    themeToDark: 'Mode Gelap',
    themeToLight: 'Mode Terang',
    welcomeTitle: 'Mulai Pemeriksaan Kualitas Data',
    welcomeDescription:
      'Unggah file CSV atau Excel (.xlsx/.xls) operasional Anda, atau pilih salah satu preset di sidebar untuk melihat preview data dan menjalankan audit kualitas otomatis.',
    uploadTitle: 'Unggah Dataset CSV / Excel',
    uploadSubtitle:
      'Siap membaca file .csv, .xlsx, dan .xls langsung di browser.',
    dropTitle: 'Tarik & lepas file CSV atau Excel ke area ini',
    dropActivePrompt: 'Lepaskan file untuk memuat data ke tabel preview',
    dropDescription:
      'Mendukung .csv (koma/titik koma) serta Excel .xlsx/.xls (otomatis membaca sheet pertama).',
    selectFileButton: 'Pilih File CSV / Excel',
    loadingFile: 'Membaca file...',
    specEncoding: 'FORMAT: .CSV · .XLSX · .XLS · SHEET 1 AUTO',
    privacyNote: 'Privasi terjaga tanpa unggah server',
    qcInfoTitle: 'Apa yang Diperiksa DataCare?',
    qcModuleBadge: '4 MODUL',
    datasetSourcePreset: 'Preset Dataset',
    datasetSourceUpload: 'File Unggahan',
    sheetLabel: 'Sheet',
    rowsLabel: 'Baris',
    columnsLabel: 'Kolom',
    backToHomeButton: 'Kembali ke Beranda',
    resetDataButton: 'Reset / Ganti Data',
    tabs: {
      groupLabel: 'Navigasi tampilan workspace',
      qcWorkspace: 'QC Workspace',
      miniBiDashboard: 'Mini-BI Dashboard',
    },
    bi: {
      cautionBanner:
        'Perhatian: Data Health Score saat ini {score}% (di bawah target 90%). Grafik di bawah mungkin masih terpengaruh oleh data yang belum bersih.',
      readyBadge: 'Data Siap Analisis',
      readyBannerDesc:
        'Kualitas data memenuhi patokan operasional ≥ 90%. Visualisasi di bawah siap dipakai untuk tinjauan cepat.',
      backToQcButton: 'Bersihkan di QC Workspace',
      dashboardTitle: 'Visualisasi Ringkas',
      chartCountBadge: '{count} grafik',
      addChartButton: 'Tambah Grafik',
      resetChartsButton: 'Reset Grafik',
      downloadingLabel: 'Mengunduh...',
      editTitleAriaLabel: 'Edit judul grafik',
      editChartAriaLabel: 'Edit konfigurasi & warna grafik',
      downloadChartAriaLabel: 'Unduh grafik sebagai PNG',
      deleteChartAriaLabel: 'Hapus grafik tambahan',
      inlineTitleHint: 'Enter simpan · Esc batal',
      ecommerceStockChartTitle: 'Total Stok per Kategori',
      ecommercePriceChartTitle: 'Total Harga per Kategori',
      ecommerceStatusChartTitle: 'Distribusi Status Produk',
      distributionByColumnTitle: 'Distribusi {column}',
      autoTitleCount: 'Jumlah Baris per {category}',
      autoTitleSum: 'Total {value} per {category}',
      autoTitleAvg: 'Rata-rata {value} per {category}',
      autoYAxisCount: 'Jumlah Baris',
      autoYAxisSum: 'Total {value}',
      autoYAxisAvg: 'Rata-rata {value}',
      autoXAxisQcColumn: 'Nama Kolom',
      subtitleCount: 'Kolom {category} · Jumlah Baris (Count)',
      subtitleSum: 'Kolom {category} · Total (Sum) {value}',
      subtitleAvg: 'Kolom {category} · Rata-rata (Avg) {value}',
      qcColumnsChartTitle: 'Anomali QC per Kolom',
      qcColumnsChartSubtitle:
        'Jumlah sel bermasalah yang terdeteksi di tiap kolom',
      qcStatusChartTitle: 'Distribusi Status QC Baris',
      qcStatusChartSubtitle:
        'Proporsi baris bersih, warning, dan error kritis',
      recordsLabel: 'Jumlah Baris',
      sumLabel: 'Total',
      avgLabel: 'Rata-rata',
      flaggedCellsLabel: 'Sel Bermasalah',
      excludedInvalidNote:
        '{count} baris dengan nilai negatif atau kosong diabaikan agar grafik tetap akurat.',
      emptyCategory: '(Kosong)',
      othersCategory: 'Lainnya',
      noChartData: 'Belum ada data yang cukup untuk ditampilkan pada grafik.',
      qcStatus: {
        clean: 'Data Bersih',
        warning: 'Perlu Cek (Warning)',
        error: 'Error Kritis',
      },
      colorPresets: {
        teal: 'Teal',
        blue: 'Biru',
        purple: 'Ungu',
        amber: 'Amber',
        rose: 'Rose',
        green: 'Emerald',
        slate: 'Slate',
      },
      builder: {
        modalTitle: 'Tambah Grafik Baru',
        modalSubtitle:
          'Pilih tipe grafik, kolom kategori, warna grafik, dan label sumbu untuk presentasi.',
        editModalTitle: 'Edit Grafik',
        editModalSubtitle:
          'Sesuaikan tipe, kolom, warna grafik, atau label sumbu X & Y grafik ini.',
        closeAriaLabel: 'Tutup dialog grafik',
        titleLabel: 'Judul Grafik',
        titlePlaceholder: 'Contoh: Total Stok per Kategori',
        chartTypeLabel: 'Tipe Grafik',
        types: {
          bar: 'Bar Chart',
          donut: 'Pie / Donut',
          line: 'Line Chart',
          area: 'Area Chart',
        },
        colorPickerLabel: 'Warna Grafik',
        customColorAriaLabel: 'Pilih warna bebas',
        hexInputAriaLabel: 'Kode warna hex',
        colorPickerHint:
          'Pilih warna cepat, klik roda warna (+), atau tempel kode hex brand/slide Anda.',
        donutColorHint:
          'Pie / Donut otomatis membuat variasi warna harmonis dari warna utama.',
        categoryColumnLabel: 'Kolom Kategori (Sumbu X / Label)',
        aggregationLabel: 'Metode Hitung (Agregasi)',
        aggregations: {
          count: 'Jumlah Baris (Count)',
          sum: 'Total (Sum)',
          avg: 'Rata-rata (Average)',
        },
        valueColumnLabel: 'Kolom Nilai (Sumbu Y)',
        valueColumnHintCount:
          'Tidak diperlukan saat metode hitung = Jumlah Baris (Count).',
        noNumericColumnsHint:
          'Dataset ini tidak memiliki kolom numerik untuk Total (Sum) atau Rata-rata (Average).',
        xAxisLabel: 'Label Sumbu X (Opsional)',
        yAxisLabel: 'Label Sumbu Y (Opsional)',
        axisLabelHint:
          'Kosongkan untuk memakai nama otomatis dari kolom & metode hitung.',
        cancelButton: 'Batal',
        submitButton: 'Tambahkan',
        saveButton: 'Simpan Perubahan',
      },
    },
    previewSectionTitle: 'Tabel Audit & Preview Data',
    previewSectionHint:
      'Klik sel mana pun untuk edit manual (Enter simpan · Esc batal), atau hover sel berwarna untuk detail error.',
    previewTruncatedNotice:
      'Menampilkan 500 baris pertama dari {total} baris terfilter untuk menjaga performa.',
    emptyCellLabel: 'Sel kosong',
    rowNumberHeader: '#',
    dismissErrorLabel: 'Tutup pesan kesalahan',
    cleaning: {
      autoFixButton: '1-Click Auto-Fix',
      restoreOriginalButton: 'Kembalikan Data Asli',
      inlineEditHint: 'Klik sel untuk edit langsung · Enter simpan · Esc batal',
      editCellAriaLabel: 'Edit kolom {column} baris {row}',
      autoFixSuccess: '{total} perbaikan otomatis diterapkan',
      autoFixNoChanges:
        'Semua format otomatis sudah rapi. Perbaiki sel merah secara manual.',
      detailDuplicates: '{count} duplikat dihapus',
      detailTrimmed: '{count} spasi dirapikan',
      detailCategories: '{count} teks diseragamkan',
      detailDates: '{count} tanggal ke YYYY-MM-DD',
      restoredNotice: 'Data dikembalikan ke kondisi awal.',
      dismissNoticeLabel: 'Tutup notifikasi',
    },
    export: {
      buttonLabel: 'Export Data Bersih',
      menuAriaLabel: 'Pilih format export data bersih',
      downloadCsvTitle: 'Unduh CSV (.csv)',
      downloadCsvDesc: 'Data bersih siap pakai untuk sistem lain',
      downloadExcelTitle: 'Unduh Excel (.xlsx)',
      downloadExcelDesc: '2 sheet: Clean_Data & QC_Audit_Summary',
      sheetCleanData: 'Clean_Data',
      sheetAuditSummary: 'QC_Audit_Summary',
      successNotice: 'Berhasil mengunduh {fileName}',
      warningTitle: 'Data Health Score Masih Di Bawah 90%',
      warningMessage:
        'Data Health Score saat ini {score}% (di bawah patokan 90%). Tetap lanjutkan export data ke {format}?',
      warningCancelButton: 'Batal & Perbaiki Dulu',
      warningProceedButton: 'Tetap Unduh ({format})',
      summaryTitle: 'Ringkasan Audit QC DataCare',
      summaryDatasetLabel: 'Dataset',
      summaryExportDateLabel: 'Tanggal Export',
      summaryRowsColsLabel: 'Jumlah Baris / Kolom',
      summaryInitialScoreLabel: 'Data Health Score (Awal)',
      summaryCurrentScoreLabel: 'Data Health Score (Sekarang)',
      summaryScoreDeltaLabel: 'Perubahan Skor',
      summaryTotalChangesLabel: 'Total Perubahan Tercatat',
      summaryRemainingErrorsLabel: 'Sisa Error Kritis',
      summaryRemainingWarningsLabel: 'Sisa Warning',
      noAuditChangesRow: 'Belum ada perubahan data yang tercatat.',
      auditColumns: {
        row: 'Baris',
        column: 'Kolom',
        before: 'Before',
        after: 'After',
        source: 'Sumber',
      },
    },
    kpi: {
      healthScoreLabel: 'Data Health Score',
      healthScoreFormula:
        'Dihitung dari: {valid} baris bebas error kritis ÷ {total} total baris',
      healthReady: 'Siap Dianalisis',
      healthCaution: 'Perlu Review',
      healthNotReady: 'Belum Layak',
      readinessTarget: 'Target siap analisis: ≥ 90% (patokan operasional)',
      readinessGap: 'Kurang {gap}% lagi untuk mencapai target siap analisis',
      readinessMet: 'Target kelayakan operasional ≥ 90% tercapai',
      recommendedActionTitle: 'Langkah Disarankan',
      adviceNotReadyAutoFix:
        "Klik '1-Click Auto-Fix' untuk membereskan format & duplikat secara cepat, atau langsung klik sel di tabel untuk edit manual.",
      adviceNotReadyManual:
        "Perbaikan otomatis selesai, tetapi masih ada {errors} error kritis yang butuh keputusan manual. Aktifkan filter 'Hanya Bermasalah' dan klik langsung sel merah untuk memperbaikinya.",
      adviceCaution:
        "Periksa sisa baris bermasalah di filter 'Hanya Bermasalah' dan verifikasi data sebelum digunakan untuk laporan atau eksekusi.",
      adviceReady:
        'Data sudah layak secara operasional. Siap dilanjutkan ke tahap analisis atau export data bersih.',
      totalValidLabel: 'Total & Baris Valid',
      validRowsSub: '{valid} valid dari {total} baris',
      cleanRowsSub: '{clean} bersih total',
      criticalErrorsLabel: 'Jumlah Error (Kritis)',
      criticalErrorsDesc: 'Sel bermasalah yang wajib diperbaiki',
      warningsLabel: 'Jumlah Warning (Perlu Cek)',
      warningsDesc: 'Anomali ringan & inkonsistensi format',
    },
    impact: {
      title: 'Business Impact Estimator',
      statusAttention: 'Perlu Tindakan',
      statusReady: 'Siap Operasional',
      domainBadge: {
        ecommerce: 'E-Commerce SKU',
        survey: 'Data Survei',
        hr: 'HR Pelamar',
        general: 'Dataset Umum',
      },
      pillarFacts: 'Fakta Data',
      pillarEstimate: 'Estimasi',
      pillarAction: 'Tindakan Bisnis',
      disclaimerCurrency:
        'Catatan: angka tersebut merupakan estimasi berdasarkan data, bukan kerugian aktual.',
      disclaimerRatio:
        'Catatan: angka tersebut merupakan estimasi cakupan dampak berdasarkan data, bukan kerugian aktual.',
      ecommerce: {
        factHeadline: '{count} produk perlu diperiksa sebelum campaign',
        factClean:
          '0 produk bermasalah — seluruh katalog siap untuk campaign',
        estimateLabel: 'Total nilai stok produk bermasalah',
        valuationNote:
          'Dihitung dari {valued} baris bernilai positif ({excluded} baris dengan harga ≤ 0 atau stok 0 diabaikan).',
        valuationNoteAllExcluded:
          '{excluded} baris bermasalah memiliki harga ≤ 0 atau stok 0 sehingga tidak masuk kalkulasi nilai stok.',
        valuationNoteClean:
          'Tidak ada nilai stok yang tertahan oleh anomali promo.',
        actionAutoFix:
          "Tahan campaign untuk SKU terdampak. Jalankan '1-Click Auto-Fix' untuk hapus duplikat, lalu koreksi harga ≤ 0, diskon > 100%, serta verifikasi stok produk Active.",
        actionManual:
          "Aktifkan filter 'Hanya Bermasalah' dan perbaiki harga ≤ 0, diskon > 100%, serta verifikasi produk Active berstok 0 sebelum campaign berjalan.",
        actionClean:
          'Seluruh produk bebas anomali promo. Katalog siap dipublikasikan untuk campaign atau diekspor.',
      },
      survey: {
        factHeadline:
          '{count} respons bermasalah berpotensi memengaruhi akurasi analisis — perlu validasi sebelum pelaporan',
        factClean:
          '0 respons bermasalah — seluruh sampel survei valid untuk analisis',
        estimateLabel: 'Proporsi respons terdampak ({affected} dari {total} baris)',
        actionAutoFix:
          "Tunda penyusunan laporan akhir. Rapikan duplikat & format via '1-Click Auto-Fix', lalu validasi skor di luar skala 1–5 dan isian kosong.",
        actionManual:
          "Buka filter 'Hanya Bermasalah' untuk meninjau respons dengan skor tidak valid atau data kosong sebelum analisis dilanjutkan.",
        actionClean:
          'Seluruh respons lolos validasi QC. Data survei siap digunakan untuk analisis dan pelaporan.',
      },
      hr: {
        factHeadline:
          '{count} data pelamar memiliki kontak/dokumen tidak valid — perlu verifikasi sebelum penjadwalan',
        factClean:
          '0 data pelamar bermasalah — seluruh kontak & berkas siap dijadwalkan',
        estimateLabel: 'Proporsi pelamar terdampak ({affected} dari {total} baris)',
        actionAutoFix:
          "Tahan pengiriman undangan otomatis untuk pelamar terdampak. Hapus duplikat lewat '1-Click Auto-Fix', lalu lengkapi email, nomor HP, dan status dokumen.",
        actionManual:
          "Gunakan filter 'Hanya Bermasalah' untuk memverifikasi email, nomor HP, dan kelengkapan berkas kandidat sebelum penjadwalan wawancara.",
        actionClean:
          'Seluruh data kontak dan dokumen pelamar valid. Siap dilanjutkan ke tahap penjadwalan rekrutmen.',
      },
      general: {
        factHeadline:
          '{count} baris bermasalah ditemukan — perlu validasi sebelum digunakan dalam laporan operasional',
        factClean:
          '0 baris bermasalah — seluruh data siap untuk operasional & pelaporan',
        estimateLabel: 'Proporsi data terdampak ({affected} dari {total} baris)',
        actionAutoFix:
          "Jalankan '1-Click Auto-Fix' untuk membersihkan format & duplikat, lalu tinjau sisa sel bermasalah sebelum data dipakai.",
        actionManual:
          "Aktifkan filter 'Hanya Bermasalah' dan koreksi sel bertanda merah/kuning sebelum dataset digunakan untuk pengambilan keputusan.",
        actionClean:
          'Dataset bebas dari anomali kualitas. Siap dilanjutkan ke tahap analisis atau operasional.',
      },
      breakdown: {
        invalidPrice: '{count} harga ≤ 0',
        invalidDiscount: '{count} diskon > 100%',
        zeroStockActive: '{count} stok 0 (Active)',
        negativeStock: '{count} stok negatif',
        duplicateRows: '{count} baris duplikat',
        invalidScore: '{count} skor di luar 1–5',
        missingData: '{count} baris data kosong',
        formatInconsistency: '{count} format tidak standar',
        invalidEmail: '{count} email bermasalah',
        invalidPhone: '{count} no. HP bermasalah',
        incompleteDoc: '{count} dokumen/data kosong',
        criticalErrors: '{count} error kritis',
        formatWarnings: '{count} warning format',
      },
    },
    filters: {
      groupLabel: 'Filter baris tabel berdasarkan status QC',
      all: 'Semua Data',
      issues: 'Hanya Bermasalah',
      clean: 'Data Bersih',
      emptyFilteredTitle: 'Tidak ada baris yang cocok dengan filter ini',
      emptyFilteredHint:
        'Pilih filter lain di atas untuk melihat baris data lainnya.',
    },
    auditTrail: {
      title: 'QC Audit Trail',
      subtitle: 'Ringkasan Before vs After & riwayat perubahan data',
      changesBadge: '{count} perubahan',
      toggleExpandLabel: 'Buka rincian QC Audit Trail',
      toggleCollapseLabel: 'Tutup rincian QC Audit Trail',
      beforeAfterTitle: 'Ringkasan Before vs After',
      totalChangesLabel: 'Total Perubahan',
      healthScoreCompareLabel: 'Data Health Score (Awal → Sekarang)',
      autoFixCountLabel: '{count} Auto-Fix',
      manualCountLabel: '{count} Manual Edit',
      columns: {
        rowOrId: 'Baris / ID',
        columnName: 'Nama Kolom',
        before: 'Nilai Sebelum (Before)',
        after: 'Nilai Sesudah (After)',
        source: 'Sumber Perubahan',
      },
      sources: {
        autoFix: 'Auto-Fix',
        manual: 'Manual Edit',
      },
      duplicateRemovedTag: 'Baris duplikat dihapus',
      emptyValueTag: '(kosong)',
      emptyTitle: 'Belum ada perubahan data',
      emptyMessage:
        'Belum ada perubahan data. Klik 1-Click Auto-Fix atau edit sel secara manual untuk mulai mencatat riwayat QC.',
    },
    severity: {
      error: 'Error Kritis',
      warning: 'Warning',
    },
    qcMessages: {
      missingValue: 'Sel kosong (Missing Value) wajib diisi.',
      duplicateId:
        'Nilai duplikat pada kolom {column} ("{value}" muncul {count}x).',
      extraWhitespace: 'Terdapat spasi berlebih di awal atau akhir teks.',
      invalidNumber: 'Nilai bukan angka yang valid.',
      priceNonPositive: 'Harga tidak boleh 0 atau negatif (<= 0).',
      discountOutOfRange: 'Diskon harus berada di rentang 0% hingga 100%.',
      negativeStock: 'Stok tidak boleh bernilai negatif.',
      zeroStockActive:
        'Stok bernilai 0 tetapi status produk masih "Active" (perlu dicek).',
      satisfactionOutOfRange: 'Skor kepuasan harus berada di skala 1 hingga 5.',
      invalidDateFormat:
        'Format tanggal tidak standar; gunakan format YYYY-MM-DD.',
      ageOutOfRange: 'Usia di luar rentang wajar (1–120).',
      invalidEmail: 'Format email tidak valid (harus memiliki @ dan domain).',
      phoneContainsLetters: 'Nomor HP tidak boleh mengandung huruf.',
      phoneInvalidLength:
        'Nomor HP tidak valid (minimal 10 digit dan bukan angka berulang).',
      inconsistentCategory:
        'Penulisan kategori tidak seragam (disarankan: "{expected}").',
      inconsistentText:
        'Penulisan teks tidak konsisten atau terdapat spasi ganda (disarankan: "{expected}").',
    },
    errors: {
      unsupportedFormat:
        'Format file tidak didukung. Harap unggah file berformat .csv, .xlsx, atau .xls.',
      emptyFile:
        'File tidak memiliki baris data. Pastikan file CSV atau sheet pertama Excel memiliki header dan data.',
      parseError:
        'Gagal membaca file. Pastikan file tidak rusak dan berformat CSV atau Excel yang valid.',
    },
    presets: {
      'ecommerce-sku': {
        label: '1. E-Commerce SKU',
        description: 'Duplikasi SKU, anomali harga & stok',
      },
      'data-survei': {
        label: '2. Data Survei',
        description: 'Respons kosong, skala & outlier',
      },
      'hr-pelamar': {
        label: '3. HR Pelamar',
        description: 'Format email, nomor HP & posisi',
      },
    },
    qcCapabilities: {
      'duplicates-missing': {
        title: 'Deteksi Duplikasi & Missing Value',
        detail: 'Menandai baris ganda, sel kosong, dan kolom tidak lengkap.',
      },
      'format-anomaly': {
        title: 'Validasi Format & Anomali Angka',
        detail: 'Mendeteksi pola email, tanggal, hingga outlier numerik.',
      },
      'business-impact': {
        title: 'Business Impact Estimator',
        detail: 'Mengukur estimasi dampak data kotor terhadap metrik bisnis.',
      },
      'audit-trail': {
        title: 'QC Audit Trail (Before vs After)',
        detail:
          'Membandingkan ringkasan kondisi data sebelum dan sesudah dibersihkan.',
      },
    },
  },
  en: {
    documentTitle: 'DataCare — Data Quality & Business Impact',
    sidebarAriaLabel: 'DataCare Workspace Navigation',
    brandHomeAriaLabel: 'DataCare — Back to Home',
    brandSubtitle: 'Data Quality & Business Impact',
    statusBadge: 'READY • CSV / EXCEL',
    profile: {
      greetingPrefix: 'Hi,',
      guestName: 'Guest',
      setNameCta: 'Set Name',
      editProfileAriaLabel: 'Set or edit local profile',
      modalTitle: 'Local Profile',
      modalSubtitle: 'Saved locally in your browser — no login required.',
      closeAriaLabel: 'Close profile settings',
      nameLabel: 'Display / Full Name',
      namePlaceholder: 'e.g. Cahaya Bunga',
      roleLabel: 'Role / Title (Optional)',
      rolePlaceholder: 'e.g. Data Analyst, Operations, HR Admin',
      saveButton: 'Save',
      cancelButton: 'Cancel',
      resetButton: 'Reset Profile',
      logoutButton: 'Logout',
    },
    auth: {
      heroHeadline: 'Instant Data Quality Control & Mini-BI in Your Browser',
      heroDescription:
        'Automatically audit CSV/Excel anomalies, clean datasets in one click, estimate business impact, and build presentation-ready visuals.',
      heroHighlights: [
        'Automated QC validation with Data Health Score & ≥ 90% benchmark',
        'Business Impact Estimator & full QC Audit Trail (Before vs After)',
        'Interactive Mini-BI Dashboard + Clean CSV & 2-sheet Excel export',
      ],
      localPrivacyBadge: '100% Client-Side • Your Data Stays in Browser',
      loginTab: 'Sign In',
      registerTab: 'Register',
      loginTitle: 'Sign In to DataCare',
      loginSubtitle:
        'Use the local account you registered in this browser.',
      registerTitle: 'Create a Local Account',
      registerSubtitle:
        'Save your name and workspace access locally in your browser.',
      nameLabel: 'Full Name',
      namePlaceholder: 'e.g. Cahaya Bunga',
      emailLabel: 'Email',
      emailPlaceholder: 'nama@gmail.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'At least 6 characters',
      passwordHint: 'Minimum 6 characters',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      loginSubmitButton: 'Sign In',
      registerSubmitButton: 'Create Account',
      orDivider: 'or',
      demoButton: 'Try Instantly (Demo Mode)',
      demoHint: 'Jump straight into the workspace without creating an account.',
      demoBadge: 'Demo Mode',
      logoutButton: 'Logout',
      logoutAriaLabel: 'Log out of DataCare session',
      switchToRegisterPrompt: "Don't have an account yet?",
      switchToRegisterAction: 'Register now',
      switchToLoginPrompt: 'Already have an account?',
      switchToLoginAction: 'Sign in here',
      errors: {
        nameRequired: 'Please enter your full name.',
        invalidEmail: 'Invalid email address. Example: nama@gmail.com.',
        passwordTooShort: 'Password must be at least 6 characters long.',
        emailAlreadyExists:
          'This email is already registered in this browser. Please sign in instead.',
        invalidCredentials:
          'Email or password does not match. Check your details or try Demo Mode.',
      },
      demo: {
        bannerBadge: 'Demo Mode',
        bannerQuota:
          'Remaining quota: Auto-Fix ({autoFix}/1) · Download ({download}/1) · Register/Sign In for unlimited quota',
        bannerCta: 'Sign In / Register',
        modalTitle: 'Demo Session Complete!',
        modalDescCompleted:
          'You have tried Auto-Fix and exported your results. Register a free account now for unlimited access and 30-day workspace history.',
        modalDescAutoFix:
          'Your 1x 1-Click Auto-Fix demo quota has been used. Register a free account now for unlimited access and 30-day workspace history.',
        modalDescDownload:
          'Your 1x Export / Chart Download demo quota has been used. Register a free account now for unlimited access and 30-day workspace history.',
        quotaAutoFixLabel: 'Auto-Fix',
        quotaDownloadLabel: 'Downloads',
        quotaHistoryLabel: '30-Day History',
        quotaLockedValue: 'Locked',
        modalPrimaryCta: 'Sign In / Register Now',
        modalCloseButton: 'Close',
        historyLockedTitle: '30-Day History Disabled in Demo Mode',
        historyLockedDesc:
          'Sign in or register a free account to enable automatic saving of up to 10 recent sessions for 30 days.',
      },
    },
    history: {
      buttonLabel: 'History',
      openAriaLabel: 'Open Workspace History',
      modalTitle: 'Workspace History',
      modalSubtitle:
        'Stores up to 10 most recent sessions for 30 days in this browser.',
      closeAriaLabel: 'Close Workspace History',
      autoSavedLabel: 'Auto-saved',
      savingLabel: 'Saving...',
      saveNowButton: 'Save',
      saveNowTitle: 'Save current session to Workspace History now',
      recentHeading: 'Resume Recent Work',
      recentSubtitle:
        'Your latest auto-saved sessions (up to 10 sessions · 30-day retention).',
      viewAllButton: 'View All ({count})',
      activeSessionBadge: 'Currently Open',
      rowsCount: '{count} rows',
      remainingDays: '{days} days left',
      auditChangesPill: '{count} changes',
      customChartsPill: '{count} custom charts',
      openButton: 'Open / Resume',
      deleteAriaLabel: 'Delete this session from history',
      deleteButton: 'Delete',
      clearAllButton: 'Clear All History',
      clearConfirmMessage: 'Delete all saved workspace history sessions?',
      clearConfirmYes: 'Yes, Clear All',
      clearConfirmCancel: 'Cancel',
      emptyTitle: 'No workspace history yet',
      emptyMessage:
        'Upload a CSV/Excel file or open a preset to get started. Your cleaning progress and charts will auto-save locally for 30 days.',
    },
    presetsHeading: 'Quick Dataset Presets',
    activePresetBadge: 'Active',
    sidebarFooter: '100% Local in Browser • No Server',
    workspaceEyebrow:
      'OPS WORKSPACE · DATA QUALITY CONTROL & MINI-BI DASHBOARD',
    languageSwitcherLabel: 'Select interface language',
    themeToDark: 'Dark Mode',
    themeToLight: 'Light Mode',
    welcomeTitle: 'Start Your Data Quality Check',
    welcomeDescription:
      'Upload your operational CSV or Excel (.xlsx/.xls) file, or pick a preset from the sidebar to preview your table and run automated quality auditing.',
    uploadTitle: 'Upload CSV / Excel Dataset',
    uploadSubtitle:
      'Ready to read .csv, .xlsx, and .xls files directly in your browser.',
    dropTitle: 'Drag & drop your CSV or Excel file here',
    dropActivePrompt: 'Drop file to load it into the preview table',
    dropDescription:
      'Supports .csv (comma/semicolon) and Excel .xlsx/.xls (automatically reads the first sheet).',
    selectFileButton: 'Select CSV / Excel File',
    loadingFile: 'Reading file...',
    specEncoding: 'FORMAT: .CSV · .XLSX · .XLS · AUTO SHEET 1',
    privacyNote: 'Private by design with zero server uploads',
    qcInfoTitle: 'What Does DataCare Check?',
    qcModuleBadge: '4 MODULES',
    datasetSourcePreset: 'Preset Dataset',
    datasetSourceUpload: 'Uploaded File',
    sheetLabel: 'Sheet',
    rowsLabel: 'Rows',
    columnsLabel: 'Columns',
    backToHomeButton: 'Back to Home',
    resetDataButton: 'Reset / Change Data',
    tabs: {
      groupLabel: 'Workspace view navigation',
      qcWorkspace: 'QC Workspace',
      miniBiDashboard: 'Mini-BI Dashboard',
    },
    bi: {
      cautionBanner:
        'Caution: Current Data Health Score is {score}% (below the 90% target). The charts below may still be affected by uncleaned data.',
      readyBadge: 'Data Ready for Analysis',
      readyBannerDesc:
        'Data quality meets the ≥ 90% operational benchmark. Visualizations below are ready for quick review.',
      backToQcButton: 'Clean in QC Workspace',
      dashboardTitle: 'Visual Overview',
      chartCountBadge: '{count} charts',
      addChartButton: 'Add Chart',
      resetChartsButton: 'Reset Charts',
      downloadingLabel: 'Downloading...',
      editTitleAriaLabel: 'Edit chart title',
      editChartAriaLabel: 'Edit chart settings & color',
      downloadChartAriaLabel: 'Download chart as PNG',
      deleteChartAriaLabel: 'Remove custom chart',
      inlineTitleHint: 'Enter to save · Esc to cancel',
      ecommerceStockChartTitle: 'Total Stock by Category',
      ecommercePriceChartTitle: 'Total Price by Category',
      ecommerceStatusChartTitle: 'Product Status Distribution',
      distributionByColumnTitle: '{column} Distribution',
      autoTitleCount: 'Row Count by {category}',
      autoTitleSum: 'Total {value} by {category}',
      autoTitleAvg: 'Average {value} by {category}',
      autoYAxisCount: 'Row Count',
      autoYAxisSum: 'Sum of {value}',
      autoYAxisAvg: 'Avg of {value}',
      autoXAxisQcColumn: 'Column Name',
      subtitleCount: '{category} column · Row Count',
      subtitleSum: '{category} column · Sum of {value}',
      subtitleAvg: '{category} column · Average of {value}',
      qcColumnsChartTitle: 'QC Anomalies by Column',
      qcColumnsChartSubtitle: 'Number of flagged cells detected per column',
      qcStatusChartTitle: 'Row QC Status Distribution',
      qcStatusChartSubtitle:
        'Share of clean, warning-only, and critical-error rows',
      recordsLabel: 'Rows',
      sumLabel: 'Total',
      avgLabel: 'Average',
      flaggedCellsLabel: 'Flagged Cells',
      excludedInvalidNote:
        '{count} rows with negative or empty values were ignored to keep the chart accurate.',
      emptyCategory: '(Empty)',
      othersCategory: 'Others',
      noChartData: 'Not enough valid data to render this chart.',
      qcStatus: {
        clean: 'Clean Rows',
        warning: 'Warnings Only',
        error: 'Critical Errors',
      },
      colorPresets: {
        teal: 'Teal',
        blue: 'Blue',
        purple: 'Purple',
        amber: 'Amber',
        rose: 'Rose',
        green: 'Emerald',
        slate: 'Slate',
      },
      builder: {
        modalTitle: 'Add New Chart',
        modalSubtitle:
          'Choose chart type, columns, custom color, and presentation axis labels.',
        editModalTitle: 'Edit Chart',
        editModalSubtitle:
          'Adjust chart type, columns, custom color, or X & Y axis labels.',
        closeAriaLabel: 'Close chart dialog',
        titleLabel: 'Chart Title',
        titlePlaceholder: 'e.g. Total Stock by Category',
        chartTypeLabel: 'Chart Type',
        types: {
          bar: 'Bar Chart',
          donut: 'Pie / Donut',
          line: 'Line Chart',
          area: 'Area Chart',
        },
        colorPickerLabel: 'Chart Color',
        customColorAriaLabel: 'Pick any custom color',
        hexInputAriaLabel: 'Hex color code',
        colorPickerHint:
          'Pick a quick swatch, open the color wheel (+), or paste your brand/slide hex code.',
        donutColorHint:
          'Pie / Donut automatically generates harmonious shades from your chosen base color.',
        categoryColumnLabel: 'Category Column (X-Axis / Label)',
        aggregationLabel: 'Aggregation Method',
        aggregations: {
          count: 'Row Count (Count)',
          sum: 'Total (Sum)',
          avg: 'Average (Avg)',
        },
        valueColumnLabel: 'Value Column (Y-Axis)',
        valueColumnHintCount:
          'Not needed when aggregation is set to Row Count.',
        noNumericColumnsHint:
          'This dataset has no numeric columns available for Sum or Average.',
        xAxisLabel: 'X-Axis Label (Optional)',
        yAxisLabel: 'Y-Axis Label (Optional)',
        axisLabelHint:
          'Leave blank to use automatic labels based on selected column & aggregation.',
        cancelButton: 'Cancel',
        submitButton: 'Add Chart',
        saveButton: 'Save Changes',
      },
    },
    previewSectionTitle: 'QC Audit & Data Preview Table',
    previewSectionHint:
      'Click any cell to edit inline (Enter to save · Esc to cancel), or hover a highlighted cell for issue details.',
    previewTruncatedNotice:
      'Showing the first 500 rows out of {total} filtered rows to keep the preview responsive.',
    emptyCellLabel: 'Empty cell',
    rowNumberHeader: '#',
    dismissErrorLabel: 'Dismiss error message',
    cleaning: {
      autoFixButton: '1-Click Auto-Fix',
      restoreOriginalButton: 'Restore Original',
      inlineEditHint: 'Click any cell to edit inline · Enter save · Esc cancel',
      editCellAriaLabel: 'Edit column {column} row {row}',
      autoFixSuccess: '{total} automatic fixes applied',
      autoFixNoChanges:
        'All auto-fixable formats are already clean. Fix red cells manually.',
      detailDuplicates: '{count} duplicates removed',
      detailTrimmed: '{count} spaces trimmed',
      detailCategories: '{count} labels standardized',
      detailDates: '{count} dates formatted to YYYY-MM-DD',
      restoredNotice: 'Dataset restored to its original state.',
      dismissNoticeLabel: 'Dismiss notification',
    },
    export: {
      buttonLabel: 'Export Clean Data',
      menuAriaLabel: 'Choose clean data export format',
      downloadCsvTitle: 'Download CSV (.csv)',
      downloadCsvDesc: 'Cleaned table ready for downstream tools',
      downloadExcelTitle: 'Download Excel (.xlsx)',
      downloadExcelDesc: '2 sheets: Clean_Data & QC_Audit_Summary',
      sheetCleanData: 'Clean_Data',
      sheetAuditSummary: 'QC_Audit_Summary',
      successNotice: 'Successfully downloaded {fileName}',
      warningTitle: 'Data Health Score Below 90%',
      warningMessage:
        'Current Data Health Score is {score}% (below the 90% benchmark). Continue exporting to {format} anyway?',
      warningCancelButton: 'Cancel & Clean First',
      warningProceedButton: 'Export Anyway ({format})',
      summaryTitle: 'DataCare QC Audit Summary',
      summaryDatasetLabel: 'Dataset',
      summaryExportDateLabel: 'Export Date',
      summaryRowsColsLabel: 'Rows / Columns',
      summaryInitialScoreLabel: 'Data Health Score (Before)',
      summaryCurrentScoreLabel: 'Data Health Score (Current)',
      summaryScoreDeltaLabel: 'Score Delta',
      summaryTotalChangesLabel: 'Total Logged Changes',
      summaryRemainingErrorsLabel: 'Remaining Critical Errors',
      summaryRemainingWarningsLabel: 'Remaining Warnings',
      noAuditChangesRow: 'No data changes were recorded prior to export.',
      auditColumns: {
        row: 'Row',
        column: 'Column',
        before: 'Before',
        after: 'After',
        source: 'Source',
      },
    },
    kpi: {
      healthScoreLabel: 'Data Health Score',
      healthScoreFormula:
        'Calculated from: {valid} critical-error-free rows ÷ {total} total rows',
      healthReady: 'Ready',
      healthCaution: 'Caution',
      healthNotReady: 'Not Ready',
      readinessTarget: 'Analysis-ready target: ≥ 90% (operational benchmark)',
      readinessGap: '{gap}% more needed to reach the analysis-ready target',
      readinessMet: 'Operational readiness target ≥ 90% achieved',
      recommendedActionTitle: 'Recommended Next Step',
      adviceNotReadyAutoFix:
        "Click '1-Click Auto-Fix' to quickly resolve formatting & duplicates, or click any cell in the table to edit manually.",
      adviceNotReadyManual:
        "Auto-Fix is complete, but {errors} critical errors still need manual decisions. Enable the 'Issues Only' filter and click red cells directly to fix them.",
      adviceCaution:
        "Review the remaining flagged rows under the 'Issues Only' filter and verify the data before using it for reporting or execution.",
      adviceReady:
        'The dataset is operationally ready. Proceed to analysis or export your cleaned data.',
      totalValidLabel: 'Total & Valid Rows',
      validRowsSub: '{valid} valid of {total} rows',
      cleanRowsSub: '{clean} fully clean',
      criticalErrorsLabel: 'Critical Errors',
      criticalErrorsDesc: 'Flagged cells that require fixing',
      warningsLabel: 'Warnings (Needs Check)',
      warningsDesc: 'Minor anomalies & format inconsistencies',
    },
    impact: {
      title: 'Business Impact Estimator',
      statusAttention: 'Needs Action',
      statusReady: 'Operationally Ready',
      domainBadge: {
        ecommerce: 'E-Commerce SKU',
        survey: 'Survey Data',
        hr: 'HR Applicants',
        general: 'General Dataset',
      },
      pillarFacts: 'Data Facts',
      pillarEstimate: 'Estimate',
      pillarAction: 'Business Action',
      disclaimerCurrency:
        'Note: this figure is a data-based estimate, not an actual financial loss.',
      disclaimerRatio:
        'Note: this figure reflects estimated data-impact exposure, not an actual loss.',
      ecommerce: {
        factHeadline: '{count} products need review before campaign launch',
        factClean: '0 flagged products — catalog is ready for campaign launch',
        estimateLabel: 'Total stock value of flagged products',
        valuationNote:
          'Summed from {valued} rows with positive price & stock ({excluded} rows with price ≤ 0 or zero stock excluded).',
        valuationNoteAllExcluded:
          '{excluded} flagged rows have price ≤ 0 or zero stock and are excluded from stock valuation.',
        valuationNoteClean:
          'No inventory value is currently held back by promo anomalies.',
        actionAutoFix:
          "Hold campaign publishing for flagged SKUs. Run '1-Click Auto-Fix' to remove duplicates, then fix price ≤ 0, discount > 100%, and verify Active zero-stock items.",
        actionManual:
          "Enable the 'Issues Only' filter to correct price ≤ 0, discount > 100%, and verify Active zero-stock items before launching the campaign.",
        actionClean:
          'All products pass promo-readiness checks. The catalog is ready for campaign execution or export.',
      },
      survey: {
        factHeadline:
          '{count} flagged responses may affect analysis accuracy — validation needed before reporting',
        factClean:
          '0 flagged responses — all survey samples are valid for analysis',
        estimateLabel: 'Share of affected responses ({affected} of {total} rows)',
        actionAutoFix:
          "Pause final reporting. Clean duplicates & formatting via '1-Click Auto-Fix', then validate out-of-range scores (1–5) and missing entries.",
        actionManual:
          "Use the 'Issues Only' filter to review invalid satisfaction scores and missing fields before compiling the report.",
        actionClean:
          'All responses passed QC validation. The survey dataset is ready for analysis and reporting.',
      },
      hr: {
        factHeadline:
          '{count} applicant records have invalid contact/document details — verification needed before scheduling',
        factClean:
          '0 flagged applicant records — all contacts & documents are ready for scheduling',
        estimateLabel: 'Share of affected applicants ({affected} of {total} rows)',
        actionAutoFix:
          "Pause automated interview invites for flagged applicants. Remove duplicates via '1-Click Auto-Fix', then fix invalid emails, phone numbers, and missing documents.",
        actionManual:
          "Switch to the 'Issues Only' filter to verify candidate emails, phone numbers, and document status before interview scheduling.",
        actionClean:
          'All applicant contacts and documents are valid. Ready to proceed with recruitment scheduling.',
      },
      general: {
        factHeadline:
          '{count} flagged rows detected — validation needed before operational reporting',
        factClean:
          '0 flagged rows — dataset is ready for operations & reporting',
        estimateLabel: 'Share of affected rows ({affected} of {total} rows)',
        actionAutoFix:
          "Run '1-Click Auto-Fix' to clean formatting & duplicates, then review remaining flagged cells before operational use.",
        actionManual:
          "Enable the 'Issues Only' filter and fix highlighted red/amber cells before using this dataset for decision-making.",
        actionClean:
          'Dataset is free of quality anomalies. Ready for analysis or operational workflows.',
      },
      breakdown: {
        invalidPrice: '{count} price ≤ 0',
        invalidDiscount: '{count} discount > 100%',
        zeroStockActive: '{count} zero stock (Active)',
        negativeStock: '{count} negative stock',
        duplicateRows: '{count} duplicate rows',
        invalidScore: '{count} scores outside 1–5',
        missingData: '{count} rows missing data',
        formatInconsistency: '{count} non-standard formats',
        invalidEmail: '{count} invalid/missing emails',
        invalidPhone: '{count} invalid/missing phones',
        incompleteDoc: '{count} missing docs/fields',
        criticalErrors: '{count} critical errors',
        formatWarnings: '{count} format warnings',
      },
    },
    filters: {
      groupLabel: 'Filter table rows by QC status',
      all: 'All Data',
      issues: 'Issues Only',
      clean: 'Clean Data',
      emptyFilteredTitle: 'No rows match this filter',
      emptyFilteredHint: 'Switch to another filter above to view other rows.',
    },
    auditTrail: {
      title: 'QC Audit Trail',
      subtitle: 'Before vs After summary & change history log',
      changesBadge: '{count} changes',
      toggleExpandLabel: 'Expand QC Audit Trail details',
      toggleCollapseLabel: 'Collapse QC Audit Trail details',
      beforeAfterTitle: 'Before vs After Summary',
      totalChangesLabel: 'Total Changes',
      healthScoreCompareLabel: 'Data Health Score (Before → Current)',
      autoFixCountLabel: '{count} Auto-Fix',
      manualCountLabel: '{count} Manual Edit',
      columns: {
        rowOrId: 'Row / ID',
        columnName: 'Column',
        before: 'Before',
        after: 'After',
        source: 'Change Source',
      },
      sources: {
        autoFix: 'Auto-Fix',
        manual: 'Manual Edit',
      },
      duplicateRemovedTag: 'Duplicate row removed',
      emptyValueTag: '(empty)',
      emptyTitle: 'No data changes recorded yet',
      emptyMessage:
        'No data changes yet. Click 1-Click Auto-Fix or edit any cell manually to start recording the QC audit trail.',
    },
    severity: {
      error: 'Critical Error',
      warning: 'Warning',
    },
    qcMessages: {
      missingValue: 'Empty cell (Missing Value) must be filled.',
      duplicateId:
        'Duplicate value in {column} ("{value}" appears {count} times).',
      extraWhitespace: 'Extra leading or trailing whitespace detected.',
      invalidNumber: 'Value is not a valid number.',
      priceNonPositive: 'Price must be greater than 0 (cannot be <= 0).',
      discountOutOfRange: 'Discount must be between 0% and 100%.',
      negativeStock: 'Stock cannot be negative.',
      zeroStockActive:
        'Stock is 0 while product status is still "Active" (needs review).',
      satisfactionOutOfRange:
        'Satisfaction score must be within the 1–5 scale.',
      invalidDateFormat: 'Non-standard date format; expected YYYY-MM-DD.',
      ageOutOfRange: 'Age is outside a valid range (1–120).',
      invalidEmail: 'Invalid email format (must contain @ and a valid domain).',
      phoneContainsLetters: 'Phone number cannot contain alphabetic characters.',
      phoneInvalidLength:
        'Invalid phone number (minimum 10 digits and non-repeating).',
      inconsistentCategory:
        'Inconsistent category formatting (suggested: "{expected}").',
      inconsistentText:
        'Inconsistent casing or double spacing (suggested: "{expected}").',
    },
    errors: {
      unsupportedFormat:
        'Unsupported file format. Please upload a .csv, .xlsx, or .xls file.',
      emptyFile:
        'The file has no data rows. Make sure your CSV or first Excel sheet includes headers and rows.',
      parseError:
        'Failed to read the file. Please make sure it is a valid, uncorrupted CSV or Excel file.',
    },
    presets: {
      'ecommerce-sku': {
        label: '1. E-Commerce SKU',
        description: 'Duplicate SKUs, price anomalies & stock',
      },
      'data-survei': {
        label: '2. Survey Data',
        description: 'Missing responses, scales & outliers',
      },
      'hr-pelamar': {
        label: '3. HR Applicants',
        description: 'Email format, phone numbers & roles',
      },
    },
    qcCapabilities: {
      'duplicates-missing': {
        title: 'Duplicate & Missing Value Detection',
        detail: 'Flags duplicate rows, empty cells, and incomplete columns.',
      },
      'format-anomaly': {
        title: 'Format Validation & Numeric Anomalies',
        detail: 'Detects invalid emails, dates, and numeric outliers.',
      },
      'business-impact': {
        title: 'Business Impact Estimator',
        detail: 'Estimates the operational impact of dirty data on KPIs.',
      },
      'audit-trail': {
        title: 'QC Audit Trail (Before vs After)',
        detail:
          'Compares dataset quality summaries before and after cleaning.',
      },
    },
  },
}
