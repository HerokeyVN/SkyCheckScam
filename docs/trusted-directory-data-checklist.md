# [ARCHIVED 2026-12-05: the directory is hidden per ADR-009; entries surface only on exact UID/username lookup, and LG4/LG7/LG31 were removed. This checklist is kept for the data history.]

# Trusted Directory - Data Completion Checklist

Generated from a read-only audit of public/data/legit.json (33 records). Nothing in the published data was changed. The site already derives each profile link from the stored UID or username; the fields below are what an administrator still needs to confirm and record before any entry may be presented as verified.

## Audit summary

- Records with at least one numeric Facebook UID: 33 of 33.
- Records with at least one username: 30 of 33 (by fbUID entries: 35 numeric, 30 username).
- Records with a stored profile URL (fbLink): 0 of 33 - links are currently derived from the stored identifier, not stored directly.
- Records with a verification source (verificationSource): 0 of 33.
- Records with a last review date (lastReviewed): 0 of 33.
- Consequence: every entry is currently displayed as "Community recommended" with the legacy identity note. None may be labelled verified until the fields below are filled from a real review.

## Per-record checklist

For every record: open the Facebook profile from the stored UID, confirm it is the intended person, then record fbLink (the exact profile URL), verificationSource (who confirmed it and how), and lastReviewed (YYYY-MM-DD).

| ID | Name | Numeric UID | Username | Missing |
| --- | --- | --- | --- | --- |
| LG1 | Tú Yên | 100011008661801 | neyu.t2310 | fbLink, verificationSource, lastReviewed |
| LG2 | Hạ Viễn | 100009086756995 | dnkwww | fbLink, verificationSource, lastReviewed |
| LG3 | Lê Tuấn Minh | 100007225990536 | Leizee251 | fbLink, verificationSource, lastReviewed |
| LG4 | Huỳnh Phước | 100017643735829 | phuocnobu, huynh.phuoc.124330 | fbLink, verificationSource, lastReviewed |
| LG5 | Minh Anh | 100085425849260 | lim.bo05 | fbLink, verificationSource, lastReviewed |
| LG6 | Sạp nhà Bee | 61563478438166 | - | fbLink, verificationSource, lastReviewed |
| LG7 | Duật Gems / Trần Duật | 100023158430758, 100064102112535 | duattran966, duatgems | fbLink, verificationSource, lastReviewed |
| LG8 | Thanh Trần Kim | 100073985830783 | gianthuongsky | fbLink, verificationSource, lastReviewed |
| LG10 | Minh Tú | 100013473586124 | nhokvip0169 | fbLink, verificationSource, lastReviewed |
| LG11 | KChip | 100013473586124 | - | fbLink, verificationSource, lastReviewed |
| LG12 | Neit Tnii | 61563772301467 | tni304 | fbLink, verificationSource, lastReviewed |
| LG13 | Camellia Cam | 100077685060606 | nouuu13 | fbLink, verificationSource, lastReviewed |
| LG14 | Eric Edwards (Hayun) | 61553719517024 | nwk.hayun.louis | fbLink, verificationSource, lastReviewed |
| LG15 | Aki | 61555655652609 | aqui.288490 | fbLink, verificationSource, lastReviewed |
| LG16 | Ngoc Anh/Hanh | 100012981910539, 61572394531955 | dwn.hanh, hanh1952 | fbLink, verificationSource, lastReviewed |
| LG17 | Mú Mú | 100032269396636 | - | fbLink, verificationSource, lastReviewed |
| LG18 | Ling Đan | 61577647322666 | - | fbLink, verificationSource, lastReviewed |
| LG19 | Sạp Tim Candy | 61573780342660 | blood.moon.sky | fbLink, verificationSource, lastReviewed |
| LG20 | shop tim icream | 61586982883595 | - | fbLink, verificationSource, lastReviewed |
| LG21 | Lưu Ngọc Phương | 100027989918359 | lnphuong.05 | fbLink, verificationSource, lastReviewed |
| LG22 | Linh Không Biết | 100073983587692 | Jessgiauten | fbLink, verificationSource, lastReviewed |
| LG23 | Moth Jea | 100057112610337 | yami.knguyn | fbLink, verificationSource, lastReviewed |
| LG24 | Hoàng Long | 100009454544509 | longs.cunss | fbLink, verificationSource, lastReviewed |
| LG25 | Xiena Xeina | 100080635606356 | xiienaxi | fbLink, verificationSource, lastReviewed |
| LG26 | Na Na | 100045622486281 | nanafyuo | fbLink, verificationSource, lastReviewed |
| LG27 | Ning Zhou | 100003361309516 | - | fbLink, verificationSource, lastReviewed |
| LG28 | Muh Risnul Ihkwan | 100018664309441 | muh.r.ihkwan.7 | fbLink, verificationSource, lastReviewed |
| LG29 | Trần Ngọc Phong | 100047407512863 | ngocphong.tran.547 | fbLink, verificationSource, lastReviewed |
| LG30 | Phương Uyên | 100013334165976 | kami.hoshi.9 | fbLink, verificationSource, lastReviewed |
| LG31 | Ka Rodrigues | 100044280335934 | Ka.rodrigueszz | fbLink, verificationSource, lastReviewed |
| LG32 | Nguyễn Vân Khánh | 100075793698153 | nguyen.van.khanh.322298 | fbLink, verificationSource, lastReviewed |
| LG33 | Sạp Lumora | 100087153199605 | SapLumora | fbLink, verificationSource, lastReviewed |
| LG34 | Thiên Thư | 61550497514386 | inorious | fbLink, verificationSource, lastReviewed |

## Review process

1. Take the numeric UID from the record and open https://www.facebook.com/profile.php?id=<UID>.
2. Confirm the profile is the intended community member (name history, mutual context, direct confirmation from the person).
3. Record fbLink exactly as shown in the browser address bar, verificationSource (for example: confirmed by the member in the community group on a stated date), and lastReviewed.
4. Never accept identity changes from unverified user submissions alone; a correction request starts a review, it does not publish itself.
5. Re-run this audit after edits so the checklist stays truthful.
