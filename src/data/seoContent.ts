import { toSlug } from '../utils/slug';

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Bản đồ từ khóa SEO tiếng Việt theo từng loại trang (đặt tự nhiên, không nhồi nhét)
 */
export const SEO_KEYWORD_MAP = {
  home: ['phim BL vietsub', 'truyện tranh BL', 'tiểu thuyết đam mỹ', 'BLSub.top'],
  comicHub: ['truyện tranh BL', 'đọc truyện đam mỹ', 'manhua đam mỹ', 'manhwa BL'],
  novelHub: ['tiểu thuyết đam mỹ', 'đọc truyện chữ BL', 'truyện đam mỹ hoàn', 'đam mỹ việt hóa'],
  movieList: ['xem phim BL vietsub', 'phim đam mỹ hay', 'phim boys love vietsub'],
  comicDetail: ['{ten} manhua', 'đọc truyện tranh {ten}', 'truyện BL {the_loai}'],
  novelDetail: ['đọc tiểu thuyết {ten}', 'tiểu thuyết đam mỹ {the_loai}', '{ten} full'],
  movieDetail: ['xem phim {ten} vietsub', 'phim BL {ten}', 'phim đam mỹ {quoc_gia}'],
  genre: ['truyện đam mỹ {the_loai}', 'phim BL {the_loai}', '{the_loai} BL'],
  country: ['phim BL {quoc_gia}', 'manhua/manhwa {quoc_gia}', 'truyện đam mỹ {quoc_gia}'],
};

/**
 * Đoạn giới thiệu ≥ 100 từ cho từng trang thể loại / tag phổ biến
 */
export const GENRE_SEO_INTROS: Record<string, { title: string; intro: string }> = {
  abo: {
    title: 'ABO (Alpha - Beta - Omega)',
    intro:
      'Thể loại ABO là một trong những thế giới quan được yêu thích nhất trong cộng đồng đọc truyện tranh BL và tiểu thuyết đam mỹ hiện đại. Lấy bối cảnh xã hội phân tầng theo giới tính thứ hai gồm Alpha mạnh mẽ, Beta bình thường và Omega sở hữu tin tức tố đặc trưng, các tác phẩm ABO khai thác sâu mối liên kết định mệnh, bản năng chiếm hữu cũng như hành trình vượt qua định kiến. Tại BLSub.top, bộ sưu tập truyện ABO đam mỹ, manhua ABO và phim BL liên quan được chọn lọc kỹ lưỡng, cập nhật chương mới liên tục với chất lượng hiển thị sắc nét và trải nghiệm đọc mượt mà trên điện thoại.',
  },
  'trong-sinh': {
    title: 'Trọng Sinh',
    intro:
      'Truyện đam mỹ trọng sinh luôn mang đến sức hút mạnh mẽ nhờ cốt truyện báo thù, sửa chữa sai lầm và cơ hội viết lại định mệnh. Nhân vật chính thường quay trở về quá khứ với đầy đủ ký ức kiếp trước, từ đó nhận ra người thực sự trân trọng mình và tránh xa những cạm bẫy từng gây ra bi kịch. Dòng truyện tranh BL trọng sinh và tiểu thuyết đam mỹ trọng sinh thường kết hợp khéo léo yếu tố ngọt sủng, quyền mưu hoặc hiện đại showbiz. Khám phá danh sách tác phẩm trọng sinh nổi bật, phân loại rõ ràng theo tình trạng đang ra và hoàn tất để dễ dàng lựa chọn mỗi ngày trên BLSub.top.',
  },
  'vuon-truong': {
    title: 'Vườn Trường',
    intro:
      'Thể loại vườn trường đưa người đọc trở về những năm tháng thanh xuân tươi đẹp với ánh nắng sân trường, đồng phục trắng và rung động đầu đời trong trẻo. Các bộ truyện tranh BL vườn trường, manhwa học đường và phim BL thanh xuân ghi điểm nhờ tình tiết gần gũi, hài hước xen lẫn những khoảnh khắc lắng đọng khó quên. Mối quan hệ từ bạn cùng bàn, đối thủ học tập đến người thương gắn bó suốt tuổi trẻ tạo nên cảm xúc nhẹ nhàng, dễ chữa lành. Danh mục vườn trường tại BLSub.top luôn được cập nhật đều đặn để bạn thưởng thức trọn vẹn trên cả điện thoại lẫn máy tính.',
  },
  'hoc-duong': {
    title: 'Học Đường',
    intro:
      'Phim và truyện BL học đường là lựa chọn hoàn hảo cho khán giả yêu thích câu chuyện tình cảm nhẹ nhàng, tự nhiên và giàu năng lượng tích cực. Bối cảnh lớp học, ký túc xá, câu lạc bộ thể thao hay mùa thi đại học tạo nên không gian quen thuộc để hai nhân vật chính dần hiểu nhau qua những thử thách tuổi trẻ. Tại BLSub.top, bạn có thể chuyển đổi linh hoạt giữa xem phim BL vietsub học đường, đọc truyện tranh BL sắc nét và tiểu thuyết thanh xuân vườn trường trong cùng một chủ đề, giúp việc tìm kiếm tác phẩm hợp gu trở nên nhanh chóng và tiện lợi hơn.',
  },
  'co-trang': {
    title: 'Cổ Trang',
    intro:
      'Đam mỹ cổ trang là kho tàng giàu chiều sâu với bối cảnh cung đình quyền mưu, giang hồ hiệp khách, tiên hiệp tu chân và mỹ thuật tinh xảo. Điểm hấp dẫn nhất của dòng truyện tranh BL cổ trang (manhua cổ trang) và tiểu thuyết cổ đại nằm ở lời văn giàu hình ảnh, mối tình khắc cốt ghi tâm cùng những màn đấu trí kịch tính giữa các thế lực. Các bộ phim BL cổ trang vietsub cũng gây ấn tượng mạnh nhờ phục trang công phu và cảm xúc bi tráng. BLSub.top tổng hợp đa dạng tác phẩm cổ trang từ ngọt sủng nhẹ nhàng đến ngược tâm sâu lắng để bạn dễ dàng theo dõi.',
  },
  'do-thi': {
    title: 'Đô Thị',
    intro:
      'Truyện đam mỹ đô thị phản ánh nhịp sống hiện đại với bối cảnh công sở, giới giải trí, tài phiệt và những mối quan hệ tình cảm trưởng thành. Không quá xa rời thực tế, thể loại đô thị cuốn hút nhờ sự va chạm giữa lý trí và cảm xúc, từ những câu chuyện hợp đồng hôn nhân, tổng tài – nhân viên đến hành trình đồng hành cùng nhau vượt qua áp lực cuộc sống. Tại BLSub.top, kho truyện tranh BL đô thị và tiểu thuyết hiện đại được trình bày gọn gàng, hỗ trợ lưu tủ truyện và tiếp tục đọc đúng chương đang dở chỉ với một chạm trên màn hình điện thoại.',
  },
  'ngot-sung': {
    title: 'Ngọt Sủng',
    intro:
      'Nếu bạn đang tìm kiếm những giây phút thư giãn nhẹ nhàng, dòng truyện tranh BL ngọt sủng và tiểu thuyết đam mỹ chữa lành chính là điểm dừng lý tưởng. Những tác phẩm này tập trung vào sự quan tâm chân thành, tương tác đáng yêu và cách hai nhân vật chính che chở, đồng hành cùng nhau mỗi ngày mà không kéo dài hiểu lầm nặng nề. Từ hiện đại công sở, vườn trường đến cổ trang điền văn, kho ngọt sủng tại BLSub.top mang đến lựa chọn phong phú, dễ đọc trước giờ nghỉ ngơi và phù hợp cho cả những độc giả mới bắt đầu tìm hiểu thể loại Boys Love.',
  },
  'nguoc-tam': {
    title: 'Ngược Tâm',
    intro:
      'Truyện đam mỹ ngược tâm chạm đến chiều sâu cảm xúc nhờ những giằng xé nội tâm, hiểu lầm định mệnh và cái giá của tình yêu. Khác với nhịp điệu êm ả của ngọt sủng, dòng truyện tranh BL và tiểu thuyết ngược tâm tạo nên dư âm mạnh mẽ khi nhân vật phải đối diện với tổn thương, chia xa và hành trình chữa lành để thực sự hiểu lòng nhau. Tại BLSub.top, các tác phẩm ngược tâm đều được gắn nhãn rõ ràng theo thể loại và tình trạng hoàn tất, giúp độc giả chủ động lựa chọn câu chuyện đúng tâm trạng cùng hệ thống bình luận chia sẻ cảm nhận.',
  },
  'xuyen-khong': {
    title: 'Xuyên Không',
    intro:
      'Xuyên không và xuyên sách mở ra không gian sáng tạo không giới hạn cho truyện tranh BL và tiểu thuyết đam mỹ. Nhân vật chính bất ngờ bước vào một thế giới cổ đại, dị giới hoặc chính cuốn tiểu thuyết vừa đọc, buộc phải vận dụng trí tuệ hiện đại để thay đổi số phận nhân vật phụ và sinh tồn trước những bước ngoặt bất ngờ. Sự kết hợp giữa yếu tố hài hước, phá án, tu tiên hay cung đấu khiến dòng truyện xuyên không luôn nằm trong nhóm được tìm đọc nhiều nhất. Khám phá danh sách cập nhật liên tục và đầy đủ tại BLSub.top.',
  },
  'huyen-huyen': {
    title: 'Huyền Huyễn',
    intro:
      'Thể loại huyền huyễn kết hợp thế giới phép thuật, thần ma, yêu tộc, tiên hiệp và những bí ẩn siêu nhiên đầy mê hoặc. Các bộ manhua huyền huyễn, truyện tranh BL kỳ ảo và tiểu thuyết đam mỹ tu chân hấp dẫn độc giả bởi hệ thống tu luyện hoành tráng, tạo hình nhân vật ấn tượng cùng tình cảm bền bỉ vượt qua sinh tử luân hồi. Trên BLSub.top, mọi tác phẩm huyền huyễn đều được phân loại rõ ràng giữa truyện tranh, tiểu thuyết và phim BL, hỗ trợ tải ảnh mượt mà và đọc thoải mái ngay cả trên thiết bị di động màn hình nhỏ.',
  },
  'hac-bang': {
    title: 'Hắc Bang',
    intro:
      'Truyện và phim BL thể loại hắc bang – mafia thu hút nhờ bầu không khí gay cấn, những cuộc đối đầu cân não giữa các gia tộc ngầm và mối tình nguy hiểm nhưng mãnh liệt. Nhân vật trong dòng tác phẩm này thường sở hữu cá tính mạnh mẽ, quá khứ phức tạp và sự bảo vệ tuyệt đối dành cho người mình yêu. Các bộ phim BL hành động hắc bang vietsub lẫn manhwa/manhua cùng chủ đề luôn tạo sức hút lớn nhờ tiết tấu nhanh và cao trào liên tục. Hãy kiểm tra nhãn độ tuổi phù hợp trước khi thưởng thức từng tác phẩm tại BLSub.top.',
  },
  'trinh-tham': {
    title: 'Trinh Thám',
    intro:
      'Đam mỹ trinh thám và phá án kết hợp hoàn hảo giữa suy luận logic sắc bén với sự ăn ý ngày càng sâu đậm của cặp đôi nhân vật chính. Mỗi vụ án là một mảnh ghép bí ẩn đòi hỏi quan sát tinh tế, giải mã động cơ tâm lý và vượt qua ranh giới giữa công lý với cảm xúc cá nhân. Dù là truyện tranh BL trinh thám, tiểu thuyết hình sự hay phim BL phá án vietsub, BLSub.top đều tuyển chọn các tác phẩm có kịch bản chặt chẽ, trình bày khoa học và dễ dàng theo dõi liên tiếp từng chương hoặc từng tập.',
  },
  'hai-huoc': {
    title: 'Hài Hước',
    intro:
      'Những bộ truyện tranh BL và phim BL hài hước là liều thuốc giải trí tuyệt vời sau giờ học và làm việc căng thẳng. Với các tình huống dở khóc dở cười, màn đối đáp duyên dáng kiểu oan gia ngõ hẹp cùng biểu cảm sinh động, thể loại này luôn mang lại tiếng cười sảng khoái và năng lượng tươi mới. Tại BLSub.top, bạn có thể lọc nhanh các tác phẩm hài hước theo quốc gia (Trung Quốc, Hàn Quốc, Nhật Bản, Thái Lan) hoặc trạng thái hoàn tất để tìm ngay một bộ phim hoặc truyện vui nhộn đọc trọn bộ.',
  },
  'huyet-toc': {
    title: 'Huyết Tộc',
    intro:
      'Huyết tộc (Vampire) mang nét đẹp ma mị, cổ điển và bí ẩn đặc trưng của dòng truyện kỳ ảo phương Tây kết hợp phong cách vẽ hiện đại châu Á. Mối liên hệ giữa ma cà rồng bất tử và con người tạo nên sức căng đầy cuốn hút giữa khát khao, sự kiềm chế và lời thề gắn bó vượt thời gian. Các bộ manhwa/manhua BL huyết tộc nổi bật nhờ bảng màu nghệ thuật và không khí lãng mạn đậm chất điện ảnh. Khám phá tuyển tập huyết tộc chọn lọc được cập nhật thường xuyên tại BLSub.top.',
  },
  'giam-cam': {
    title: 'Giam Cầm',
    intro:
      'Thể loại giam cầm khai thác chiều sâu tâm lý nặng, sự chiếm hữu cực đoan và những giằng xé ranh giới giữa yêu – hận. Đây là dòng nội dung kén người đọc và thường đi kèm yếu tố trưởng thành hoặc cảnh báo nội dung nhạy cảm, vì vậy BLSub.top luôn khuyến nghị độc giả kiểm tra kỹ nhãn độ tuổi (18+) và phần giới thiệu trước khi bắt đầu. Danh mục này được sắp xếp rõ ràng, minh bạch về tình trạng cập nhật để bạn chủ động chọn tác phẩm phù hợp với sở thích cá nhân.',
  },
  'tinh-cam': {
    title: 'Tình Cảm',
    intro:
      'Phim và truyện BL tình cảm là nền tảng cốt lõi của thế giới Boys Love, nơi mọi cung bậc từ ngại ngùng ban đầu đến gắn bó sâu sắc đều được khắc họa chân thực. Dù đặt trong bối cảnh hiện đại bình dị hay không gian kỳ ảo giàu kịch tính, điểm chạm lớn nhất vẫn là sự thấu hiểu và dũng cảm bảo vệ tình yêu của hai nhân vật chính. Tại BLSub.top, bạn có thể khám phá trọn bộ phim BL tình cảm vietsub, truyện tranh lãng mạn và tiểu thuyết đam mỹ cảm động với giao diện tối giản, dễ thao tác trên điện thoại.',
  },
  'hanh-dong': {
    title: 'Hành Động',
    intro:
      'Thể loại BL hành động mang đến nhịp độ kịch tính với những pha rượt đuổi, đối đầu gia tộc, vệ sĩ – thiếu gia hay điều tra thế giới ngầm. Bên cạnh yếu tố mãn nhãn, tuyến tình cảm giữa hai nhân vật chính phát triển tự nhiên qua việc sát cánh vượt qua hiểm nguy càng làm câu chuyện thêm đáng nhớ. BLSub.top tổng hợp các bộ phim BL hành động vietsub cùng truyện tranh kịch tính từ Thái Lan, Đài Loan, Hàn Quốc và Trung Quốc, luôn ưu tiên tốc độ tải nhanh và trải nghiệm xem ổn định trên di động.',
  },
  'thanh-xuan': {
    title: 'Thanh Xuân',
    intro:
      'Thanh xuân là khoảng thời gian đẹp nhất với những giấc mơ rực rỡ, tình bạn chân thành và mối tình đầu khó phai. Các tác phẩm BL thanh xuân dù là phim chiếu mạng, manhwa hay tiểu thuyết đều gợi nhớ cảm giác ấm áp, trong trẻo nhưng cũng không thiếu những tiếc nuối tuổi trẻ đầy chất thơ. Tại BLSub.top, mục Thanh Xuân tập hợp nhiều bộ phim BL vietsub và truyện tranh được yêu thích nhất, giúp bạn dễ dàng chọn lọc theo quốc gia sản xuất hoặc thứ tự mới cập nhật.',
  },
  'bi-an': {
    title: 'Bí Ẩn',
    intro:
      'Thể loại BL bí ẩn giữ chân khán giả bằng loạt câu hỏi chưa có lời giải, những manh mối ẩn giấu và cú ngoặt bất ngờ ở cuối mỗi tập hoặc mỗi chương. Không chỉ đơn thuần là chuyện tình cảm, các tác phẩm này xây dựng không khí hồi hộp, buộc nhân vật phải tin tưởng tuyệt đối vào nhau để chạm tới sự thật. Khám phá danh sách phim BL vietsub và truyện đam mỹ bí ẩn được cập nhật đều đặn trên BLSub.top với thông tin tóm tắt rõ ràng và danh mục liên kết thuận tiện.',
  },
  'tam-ly': {
    title: 'Tâm Lý',
    intro:
      'Phim và truyện BL tâm lý tập trung khắc họa thế giới nội tâm phức tạp, những vết thương quá khứ và hành trình trưởng thành của mỗi nhân vật. Nhờ diễn biến cảm xúc tinh tế, lời thoại sâu sắc và cách giải quyết mâu thuẫn hợp lý, dòng tác phẩm này thường để lại ấn tượng rất lâu sau khi khép lại trang cuối. Tại BLSub.top, bạn có thể dễ dàng tìm kiếm và lưu lại các bộ tâm lý xuất sắc nhất để thưởng thức chậm rãi trên điện thoại.',
  },
  'vien-tuong': {
    title: 'Viễn Tưởng',
    intro:
      'BL viễn tưởng mở rộng trí tưởng tượng qua các bối cảnh tương lai, du hành thời gian, thế giới song song, trí tuệ nhân tạo hay siêu năng lực đặc biệt. Sự sáng tạo trong thiết kế thế giới giúp mối quan hệ giữa hai nhân vật chính trở nên độc đáo và giàu kịch tính hơn bao giờ hết. Hãy khám phá tuyển tập phim BL viễn tưởng vietsub, truyện tranh khoa học giả tưởng và tiểu thuyết tinh tế đang được cập nhật liên tục tại BLSub.top.',
  },
  'hien-dai': {
    title: 'Hiện Đại',
    intro:
      'Bối cảnh hiện đại luôn chiếm vị trí đặc biệt trong lòng khán giả đam mỹ nhờ sự gần gũi với đời sống thường nhật. Từ công sở, quán cà phê, phòng trọ sinh viên đến ánh đèn sân khấu showbiz, mọi khoảnh khắc tình cảm đều trở nên chân thực và dễ đồng cảm. BLSub.top phân loại đầy đủ phim BL hiện đại vietsub, manhua/manhwa đời thường và tiểu thuyết đô thị để bạn nhanh chóng tìm được tác phẩm yêu thích.',
  },
  'toi-pham': {
    title: 'Tội Phạm',
    intro:
      'Dòng phim và truyện BL tội phạm kết hợp yếu tố hình sự, điều tra và tâm lý căng thẳng đầy cuốn hút. Những cuộc đấu trí giữa cảnh sát, thám tử và thế lực ngầm tạo nên nền tảng kịch tính vững chắc cho câu chuyện tình cảm đầy thử thách. Tại BLSub.top, danh mục tội phạm luôn ghi rõ thông tin diễn viên, quốc gia, tình trạng hoàn tất và cảnh báo độ tuổi phù hợp nhằm giúp người xem trải nghiệm an toàn, trọn vẹn.',
  },
};

/**
 * Đoạn giới thiệu ≥ 100 từ cho từng quốc gia
 */
export const COUNTRY_SEO_INTROS: Record<string, { title: string; intro: string }> = {
  'trung-quoc': {
    title: 'Trung Quốc',
    intro:
      'Trung Quốc là cái nôi của dòng tiểu thuyết đam mỹ (danmei) và manhua BL với kho tác phẩm đồ sộ từ cổ trang, tiên hiệp, xuyên không đến đô thị hiện đại. Điểm mạnh của tác phẩm Trung Quốc nằm ở xây dựng thế giới công phu, ngôn từ giàu chất thơ và tạo hình nhân vật ấn tượng. Tại BLSub.top, bạn có thể theo dõi đầy đủ truyện tranh manhua đam mỹ, tiểu thuyết chữ dịch mượt mà và các bộ phim BL/tình huynh đệ Trung Quốc vietsub mới cập nhật mỗi ngày, tối ưu hiển thị cho điện thoại di động.',
  },
  'han-quoc': {
    title: 'Hàn Quốc',
    intro:
      'Hàn Quốc nổi tiếng toàn cầu với dòng manhwa BL có nét vẽ hiện đại sắc nét, bố cục cuộn dọc tối ưu cho điện thoại cùng những series web-drama BL có chất lượng hình ảnh điện ảnh. Các thể loại thế mạnh của BL Hàn Quốc gồm học đường, công sở, ABO, giới giải trí và tâm lý hiện đại. BLSub.top tổng hợp liên tục các bộ phim BL Hàn Quốc vietsub và manhwa đam mỹ nổi bật, kèm tóm tắt rõ ràng và liên kết theo thể loại để bạn khám phá nhanh chóng.',
  },
  'nhat-ban': {
    title: 'Nhật Bản',
    intro:
      'Nhật Bản là quê hương của văn hóa Boys Love (BL) với dòng manga và live-action mang đậm chất tinh tế, giàu cảm xúc đời thường và cách kể chuyện nhân văn. Những tác phẩm BL Nhật Bản ghi điểm nhờ diễn xuất tự nhiên, nhịp phim nhẹ nhàng và chiều sâu tâm lý nhân vật rất đáng suy ngẫm. Tại BLSub.top, danh mục Nhật Bản quy tụ đầy đủ manga BL, tiểu thuyết và phim BL Nhật vietsub được chọn lọc kỹ, giúp bạn dễ dàng tìm bộ hợp gu mà không bị rối bởi quảng cáo che màn hình.',
  },
  'thai-lan': {
    title: 'Thái Lan',
    intro:
      'Thái Lan hiện là thị trường sản xuất phim BL sôi động nhất châu Á với hàng loạt series đa dạng từ thanh xuân vườn trường ngọt ngào, hài hước lãng mạn đến hành động gia tộc và siêu nhiên kịch tính. Phim BL Thái Lan được khán giả Việt Nam đặc biệt yêu thích nhờ chemistry tự nhiên, nhạc phim bắt tai và lịch phát sóng đều đặn. Tại BLSub.top, bạn có thể xem phim BL Thái Lan vietsub mới nhất với nhiều server dự phòng ổn định, dễ chuyển tập ngay trên điện thoại.',
  },
  'dai-loan': {
    title: 'Đài Loan',
    intro:
      'Phim BL Đài Loan gây thương nhớ bởi màu phim điện ảnh ấm áp, kịch bản chặt chẽ và sự cân bằng hài hòa giữa lãng mạn với chiều sâu cảm xúc trưởng thành. Nhiều tác phẩm từ Đài Loan đã trở thành biểu tượng của dòng phim Boys Love châu Á nhờ diễn xuất chân thành và góc quay tinh tế. Khám phá danh sách phim BL Đài Loan vietsub cùng các tác phẩm truyện liên quan đang được cập nhật trọn bộ và phân loại rõ ràng tại BLSub.top.',
  },
  'viet-nam': {
    title: 'Việt Nam',
    intro:
      'Cộng đồng sáng tác phim ngắn, tiểu thuyết và truyện tranh đam mỹ Việt Nam ngày càng phát triển với nhiều góc nhìn gần gũi về đời sống, tình bạn và hành trình tìm kiếm sự đồng điệu của người trẻ. Các tác phẩm Việt Nam mang lại cảm giác thân thuộc trong bối cảnh, ngôn ngữ và cảm xúc. BLSub.top trân trọng giới thiệu tuyển tập phim và truyện BL Việt Nam được sắp xếp khoa học, giúp độc giả dễ dàng ủng hộ và theo dõi những dự án mới nhất.',
  },
  'hong-kong': {
    title: 'Hồng Kông',
    intro:
      'Các tác phẩm mang phong cách Hồng Kông nổi bật với bầu không khí điện ảnh đặc trưng, ánh đèn neon đô thị và chiều sâu cảm xúc hoài niệm. Từ những câu chuyện hình sự, hắc bang đến tình cảm đời thường lắng đọng, phim và truyện từ Hồng Kông luôn có bản sắc riêng khó lẫn. Tại BLSub.top, danh mục Hồng Kông giúp bạn nhanh chóng lọc ra các tựa phim BL vietsub chất lượng cao cùng thông tin chi tiết về năm phát hành, diễn viên và tình trạng tập.',
  },
  'au-my': {
    title: 'Âu Mỹ',
    intro:
      'Phim và truyện BL Âu Mỹ mang đến màu sắc đa dạng, cách tiếp cận cởi mở về tình cảm và bối cảnh văn hóa phong phú. Những câu chuyện xoay quanh thanh xuân, gia đình, sự nghiệp và hành trình chấp nhận bản thân được thể hiện chân thực, gần gũi với khán giả trẻ toàn cầu. Khám phá danh sách phim BL Âu Mỹ vietsub cùng các đầu truyện liên quan được phân loại gọn gàng trên BLSub.top để thưởng thức trọn vẹn trên mọi thiết bị.',
  },
  'quoc-gia-khac': {
    title: 'Quốc Gia Khác',
    intro:
      'Bên cạnh những thị trường quen thuộc như Thái Lan, Hàn Quốc, Trung Quốc, Nhật Bản hay Đài Loan, thế giới Boys Love còn sở hữu nhiều tác phẩm thú vị đến từ Philippines, châu Âu và các quốc gia khác. Mỗi nền văn hóa mang tới một nhịp kể chuyện mới mẻ và những cặp đôi đáng nhớ. BLSub.top tập hợp đầy đủ các bộ phim BL và truyện đam mỹ quốc tế trong mục Quốc Gia Khác để bạn luôn có thêm nhiều lựa chọn mới mỗi ngày.',
  },
};

export function getGenreEditorialIntro(slugOrName: string): { title: string; intro: string } {
  const cleanSlug = toSlug(slugOrName);
  if (GENRE_SEO_INTROS[cleanSlug]) return GENRE_SEO_INTROS[cleanSlug];
  // Match substring fallback
  for (const [k, v] of Object.entries(GENRE_SEO_INTROS)) {
    if (cleanSlug.includes(k) || k.includes(cleanSlug)) return v;
  }
  const readable = slugOrName.replace(/-/g, ' ').trim();
  return {
    title: readable || 'Đam Mỹ',
    intro: `Tổng hợp tuyển chọn phim BL vietsub, truyện tranh BL (manhua, manhwa, manga) và tiểu thuyết đam mỹ thuộc thể loại ${readable || 'đặc sắc'}. Mọi tác phẩm tại BLSub.top đều được phân loại theo trạng thái đang cập nhật hoặc hoàn tất, đi kèm tóm tắt nội dung rõ ràng và liên kết nội bộ giúp bạn dễ dàng khám phá các bộ cùng thể loại và cùng tác giả. Giao diện được tối ưu ưu tiên cho điện thoại di động để tốc độ tải nhanh, đọc rõ nét và không bị làm phiền bởi quảng cáo che nội dung.`,
  };
}

export function getCountryEditorialIntro(slugOrName: string): { title: string; intro: string } {
  const cleanSlug = toSlug(slugOrName);
  if (COUNTRY_SEO_INTROS[cleanSlug]) return COUNTRY_SEO_INTROS[cleanSlug];
  for (const [k, v] of Object.entries(COUNTRY_SEO_INTROS)) {
    if (cleanSlug.includes(k) || k.includes(cleanSlug)) return v;
  }
  const readable = slugOrName.replace(/-/g, ' ').trim();
  return {
    title: readable || 'Châu Á',
    intro: `Khám phá kho phim BL vietsub, truyện tranh BL và tiểu thuyết đam mỹ đến từ ${readable || 'nhiều quốc gia'}. Danh sách được cập nhật thường xuyên theo thời gian mới nhất từ hệ thống dữ liệu, cho phép lọc nhanh theo thể loại và tình trạng phát hành. BLSub.top cam kết giữ trải nghiệm gọn nhẹ, tốc độ tải ổn định và thân thiện cho người dùng Việt Nam chủ yếu truy cập bằng điện thoại di động.`,
  };
}

export const HUB_SEO_INTROS = {
  comics:
    'BLSub.top là kho đọc truyện tranh BL và đọc truyện đam mỹ miễn phí dành cho độc giả Việt Nam, tối ưu cho màn hình điện thoại với tốc độ tải nhanh và hình ảnh sắc nét. Bộ sưu tập bao gồm manhua đam mỹ Trung Quốc, manhwa BL Hàn Quốc, manga Nhật Bản đa dạng thể loại từ ABO, trọng sinh, vườn trường đến cổ trang, đô thị và ngọt sủng. Mọi bộ truyện đều ghi rõ tác giả, tình trạng cập nhật và danh sách chương mới nhất để bạn dễ dàng theo dõi mỗi ngày.',
  novels:
    'Khám phá thư viện tiểu thuyết đam mỹ và truyện chữ BL được biên tập gọn gàng, hỗ trợ trình đọc E-Reader tùy chỉnh cỡ chữ, màu nền và phông chữ dịu mắt trên điện thoại. Từ những bộ cổ trang quyền mưu, tiên hiệp huyền huyễn đến hiện đại đô thị, vườn trường thanh xuân hay trọng sinh ngọt sủng, BLSub.top giúp bạn tìm kiếm theo thể loại, quốc gia và tình trạng hoàn tất nhanh chóng. Lưu tủ truyện để tiếp tục đọc đúng chương đang dở bất cứ lúc nào.',
  latestUpdates:
    'Trang Mới Cập Nhật tổng hợp toàn bộ phim BL vietsub, truyện tranh BL và tiểu thuyết đam mỹ vừa được thêm mới hoặc cập nhật chương/tập gần nhất trên BLSub.top. Dữ liệu được sắp xếp theo mốc thời gian cập nhật thực tế từ mới đến cũ, giúp bạn không bỏ lỡ bất kỳ diễn biến mới nào của những tác phẩm đang theo dõi.',
  rankings:
    'Trang Bảng Xếp Hạng tổng hợp các bộ phim BL vietsub, truyện tranh đam mỹ và tiểu thuyết BL được quan tâm theo dữ liệu lượt xem hiện có trong hệ thống BLSub.top. Hãy chuyển đổi giữa các mục Phim, Truyện tranh và Tiểu thuyết để khám phá những tác phẩm nổi bật nhất và lưu ngay vào danh sách yêu thích của bạn.',
};

/**
 * Kiểm tra nội dung có cần gắn nhãn cảnh báo 18+ hay không
 */
const ADULT_KEYWORDS = [
  '18+',
  'r18',
  'cao h',
  'h+',
  'nsfw',
  'adult',
  'mature',
  'sm',
  'giam cầm',
  'hắc bang',
  'cưỡng chế',
  'nhạy cảm',
];

export function isAdultContent(
  genres?: string[] | string,
  extraFlag?: string,
  title?: string
): boolean {
  const flag = String(extraFlag || '').toLowerCase().trim();
  if (flag && ['1', 'true', 'yes', 'co', 'có', '18+', 'r18'].includes(flag)) {
    return true;
  }
  const genreText = Array.isArray(genres) ? genres.join(' ') : String(genres || '');
  const haystack = `${genreText} ${flag} ${title || ''}`.toLowerCase();
  return ADULT_KEYWORDS.some((kw) => {
    if (kw === 'sm') {
      return /(?:^|[\s,;|/])sm(?:$|[\s,;|/])/.test(haystack);
    }
    return haystack.includes(kw);
  });
}

/**
 * Phân tích cột `faq` từ Google Sheet.
 * Hỗ trợ 2 định dạng:
 * 1) JSON array: [{"q":"Câu hỏi","a":"Câu trả lời"}] hoặc [{"question":"...","answer":"..."}]
 * 2) Dòng phân tách bằng dấu |: "Câu hỏi? | Câu trả lời"
 */
export function parseFaqField(rawFaq?: string): FaqItem[] {
  if (!rawFaq || !rawFaq.trim()) return [];
  const trimmed = rawFaq.trim();

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const items = parsed
          .map((entry: any) => {
            const question = String(entry?.question || entry?.q || '').trim();
            const answer = String(entry?.answer || entry?.a || '').trim();
            return question && answer ? { question, answer } : null;
          })
          .filter((x): x is FaqItem => Boolean(x));
        if (items.length > 0) return items.slice(0, 6);
      }
    } catch {
      // Fallback sang dạng dòng
    }
  }

  const lines = trimmed
    .split(/\r?\n|;;/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsedLines: FaqItem[] = [];
  for (const line of lines) {
    const parts = line.split('|');
    if (parts.length >= 2) {
      const question = parts[0].replace(/^(?:Q|Hỏi)\s*[:.]\s*/i, '').trim();
      const answer = parts.slice(1).join('|').replace(/^(?:A|Đáp)\s*[:.]\s*/i, '').trim();
      if (question && answer) {
        parsedLines.push({ question, answer });
      }
    }
  }
  return parsedLines.slice(0, 6);
}

/**
 * Tạo danh sách FAQ thực tế (chỉ dựa trên dữ liệu thực có trên trang) khi cột faq trống
 */
export function buildDetailFaqs(params: {
  kind: 'comic' | 'novel' | 'movie';
  title: string;
  author?: string;
  genres?: string[];
  country?: string;
  statusLabel: string;
  countLabel?: string;
  customFaq?: string;
}): FaqItem[] {
  const fromSheet = parseFaqField(params.customFaq);
  if (fromSheet.length > 0) return fromSheet;

  const { kind, title, author, genres, country, statusLabel, countLabel } = params;
  const genreText =
    genres && genres.length > 0 ? genres.join(', ') : 'Đam Mỹ, Boys Love';
  const isUnknownAuthor = !author || author.toLowerCase() === 'đang cập nhật';
  const verb = kind === 'movie' ? 'xem phim' : 'đọc';
  const unitLabel =
    kind === 'comic'
      ? 'truyện tranh BL'
      : kind === 'novel'
      ? 'tiểu thuyết đam mỹ'
      : 'phim BL Vietsub';

  const faqs: FaqItem[] = [
    {
      question: `${title} thuộc thể loại gì?`,
      answer: `${title} là ${unitLabel} thuộc thể loại ${genreText}${
        country && country.toLowerCase() !== 'đang cập nhật' ? `, xuất xứ ${country}` : ''
      }.`,
    },
    {
      question: `Tình trạng cập nhật hiện tại của ${title} là gì?`,
      answer: `Tác phẩm hiện ở trạng thái ${statusLabel}${
        countLabel ? ` (${countLabel})` : ''
      }. Danh sách được cập nhật tự động theo nguồn dữ liệu của BLSub.top.`,
    },
  ];

  if (!isUnknownAuthor && kind !== 'movie') {
    faqs.push({
      question: `Tác giả của ${title} là ai?`,
      answer: `${title} do tác giả ${author} sáng tác. Bạn có thể tham khảo mục truyện cùng thể loại hoặc cùng tác giả ngay bên dưới.`,
    });
  } else {
    faqs.push({
      question: `Có thể ${verb} ${title} trên điện thoại không?`,
      answer: `Có. BLSub.top tối ưu giao diện ưu tiên cho điện thoại di động, hỗ trợ lưu vào danh sách yêu thích và ghi nhớ tiến độ ${
        kind === 'movie' ? 'tập phim' : 'chương'
      } đang ${kind === 'movie' ? 'xem' : 'đọc'}.`,
    });
  }

  return faqs;
}
