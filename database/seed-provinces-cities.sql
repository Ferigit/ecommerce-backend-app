-- ============================================
-- SEED IRANIAN PROVINCES & CITIES
-- ============================================

-- Insert Provinces (استان‌ها)
INSERT INTO provinces (name, name_fa) VALUES
('Tehran', 'تهران'),
('Isfahan', 'اصفهان'),
('Fars', 'فارس'),
('Khorasan Razavi', 'خراسان رضوی'),
('Khuzestan', 'خوزستان'),
('Mazandaran', 'مازندران'),
('East Azerbaijan', 'آذربایجان شرقی'),
('West Azerbaijan', 'آذربایجان غربی'),
('Kerman', 'کرمان'),
('Gilan', 'گیلان'),
('Alborz', 'البرز'),
('Qom', 'قم'),
('Yazd', 'یزد'),
('Kermanshah', 'کرمانشاه'),
('Golestan', 'گلستان'),
('Hormozgan', 'هرمزگان'),
('Bushehr', 'بوشهر'),
('Zanjan', 'زنجان'),
('Hamedan', 'همدان'),
('Markazi', 'مرکزی'),
('Qazvin', 'قزوین'),
('Kurdistan', 'کردستان'),
('Lorestan', 'لرستان'),
('Ardabil', 'اردبیل'),
('Sistan and Baluchestan', 'سیستان و بلوچستان'),
('Semnan', 'سمنان'),
('Chaharmahal and Bakhtiari', 'چهارمحال و بختیاری'),
('Kohgiluyeh and Boyer-Ahmad', 'کهگیلویه و بویراحمد'),
('South Khorasan', 'خراسان جنوبی'),
('North Khorasan', 'خراسان شمالی'),
('Ilam', 'ایلام')
ON CONFLICT DO NOTHING;

-- Insert Major Cities for Tehran Province
INSERT INTO cities (province_id, name, name_fa) 
SELECT id, 'Tehran', 'تهران' FROM provinces WHERE name = 'Tehran'
UNION ALL
SELECT id, 'Rey', 'ری' FROM provinces WHERE name = 'Tehran'
UNION ALL
SELECT id, 'Shemiranat', 'شمیرانات' FROM provinces WHERE name = 'Tehran'
UNION ALL
SELECT id, 'Islamshahr', 'اسلامشهر' FROM provinces WHERE name = 'Tehran'
UNION ALL
SELECT id, 'Karaj', 'کرج' FROM provinces WHERE name = 'Alborz'
UNION ALL
SELECT id, 'Isfahan', 'اصفهان' FROM provinces WHERE name = 'Isfahan'
UNION ALL
SELECT id, 'Kashan', 'کاشان' FROM provinces WHERE name = 'Isfahan'
UNION ALL
SELECT id, 'Najafabad', 'نجف‌آباد' FROM provinces WHERE name = 'Isfahan'
UNION ALL
SELECT id, 'Shiraz', 'شیراز' FROM provinces WHERE name = 'Fars'
UNION ALL
SELECT id, 'Marvdasht', 'مرودشت' FROM provinces WHERE name = 'Fars'
UNION ALL
SELECT id, 'Mashhad', 'مشهد' FROM provinces WHERE name = 'Khorasan Razavi'
UNION ALL
SELECT id, 'Neyshabur', 'نیشابور' FROM provinces WHERE name = 'Khorasan Razavi'
UNION ALL
SELECT id, 'Sabzevar', 'سبزوار' FROM provinces WHERE name = 'Khorasan Razavi'
UNION ALL
SELECT id, 'Ahvaz', 'اهواز' FROM provinces WHERE name = 'Khuzestan'
UNION ALL
SELECT id, 'Abadan', 'آبادان' FROM provinces WHERE name = 'Khuzestan'
UNION ALL
SELECT id, 'Dezful', 'دزفول' FROM provinces WHERE name = 'Khuzestan'
UNION ALL
SELECT id, 'Sari', 'ساری' FROM provinces WHERE name = 'Mazandaran'
UNION ALL
SELECT id, 'Babol', 'بابل' FROM provinces WHERE name = 'Mazandaran'
UNION ALL
SELECT id, 'Amol', 'آمل' FROM provinces WHERE name = 'Mazandaran'
UNION ALL
SELECT id, 'Tabriz', 'تبریز' FROM provinces WHERE name = 'East Azerbaijan'
UNION ALL
SELECT id, 'Maragheh', 'مراغه' FROM provinces WHERE name = 'East Azerbaijan'
UNION ALL
SELECT id, 'Urmia', 'ارومیه' FROM provinces WHERE name = 'West Azerbaijan'
UNION ALL
SELECT id, 'Khoy', 'خوی' FROM provinces WHERE name = 'West Azerbaijan'
UNION ALL
SELECT id, 'Kerman', 'کرمان' FROM provinces WHERE name = 'Kerman'
UNION ALL
SELECT id, 'Rafsanjan', 'رفسنجان' FROM provinces WHERE name = 'Kerman'
UNION ALL
SELECT id, 'Rasht', 'رشت' FROM provinces WHERE name = 'Gilan'
UNION ALL
SELECT id, 'Bandar Anzali', 'بندر انزلی' FROM provinces WHERE name = 'Gilan'
UNION ALL
SELECT id, 'Qom', 'قم' FROM provinces WHERE name = 'Qom'
UNION ALL
SELECT id, 'Yazd', 'یزد' FROM provinces WHERE name = 'Yazd'
UNION ALL
SELECT id, 'Kermanshah', 'کرمانشاه' FROM provinces WHERE name = 'Kermanshah'
UNION ALL
SELECT id, 'Gorgan', 'گرگان' FROM provinces WHERE name = 'Golestan'
UNION ALL
SELECT id, 'Bandar Abbas', 'بندر عباس' FROM provinces WHERE name = 'Hormozgan'
UNION ALL
SELECT id, 'Kish', 'کیش' FROM provinces WHERE name = 'Hormozgan'
UNION ALL
SELECT id, 'Bushehr', 'بوشهر' FROM provinces WHERE name = 'Bushehr'
UNION ALL
SELECT id, 'Zanjan', 'زنجان' FROM provinces WHERE name = 'Zanjan'
UNION ALL
SELECT id, 'Hamedan', 'همدان' FROM provinces WHERE name = 'Hamedan'
UNION ALL
SELECT id, 'Arak', 'اراک' FROM provinces WHERE name = 'Markazi'
UNION ALL
SELECT id, 'Qazvin', 'قزوین' FROM provinces WHERE name = 'Qazvin'
UNION ALL
SELECT id, 'Sanandaj', 'سنندج' FROM provinces WHERE name = 'Kurdistan'
UNION ALL
SELECT id, 'Khorramabad', 'خرم‌آباد' FROM provinces WHERE name = 'Lorestan'
UNION ALL
SELECT id, 'Ardabil', 'اردبیل' FROM provinces WHERE name = 'Ardabil'
UNION ALL
SELECT id, 'Zahedan', 'زاهدان' FROM provinces WHERE name = 'Sistan and Baluchestan'
UNION ALL
SELECT id, 'Semnan', 'سمنان' FROM provinces WHERE name = 'Semnan'
UNION ALL
SELECT id, 'Shahrekord', 'شهرکرد' FROM provinces WHERE name = 'Chaharmahal and Bakhtiari'
UNION ALL
SELECT id, 'Yasuj', 'یاسوج' FROM provinces WHERE name = 'Kohgiluyeh and Boyer-Ahmad'
UNION ALL
SELECT id, 'Birjand', 'بیرجند' FROM provinces WHERE name = 'South Khorasan'
UNION ALL
SELECT id, 'Bojnord', 'بجنورد' FROM provinces WHERE name = 'North Khorasan'
UNION ALL
SELECT id, 'Ilam', 'ایلام' FROM provinces WHERE name = 'Ilam'
ON CONFLICT DO NOTHING;

-- Create indexes if not exist
CREATE INDEX IF NOT EXISTS idx_provinces_name_fa ON provinces(name_fa);
CREATE INDEX IF NOT EXISTS idx_cities_name_fa ON cities(name_fa);

