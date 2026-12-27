const gd=n=>'https://www.gdweb.co.kr/sub/view.asp?Txt_fgbn=5&str_no='+n
const im=id=>'https://imweb.me/theme?template='+id
const teams=[
 ['claude','cl',[
 ['회사',gd(27289),im('S202312139a48c48d0888d'),gd(28951),gd(29132),gd(28362),gd(28260)],
 ['법무',gd(19622),im('S20260730799f6bd21729a'),gd(26895)],
 ['엔터',gd(13029),gd(28182),gd(21266),gd(26047)],
 ['프랜차이즈','https://www.banapresso.com/'],
 ['헬스','https://www.thirdspace.london/','https://gymbox.com/','https://gymboxx.com/','https://www.bodychannel.co.kr/'],
 ['필라테스','https://lookspilates.com/','https://www.reformercollective.co.uk/'],
 ['분양',gd(28968)]]],
 ['muse','mu',[
 ['입주청소','https://everyhome.kr/','https://lavieclaire.kr/','https://d.cafe24.com/sample?productCode=PTMD877791&frame=P'],
 ['학원',im('S2026100127bc5467ae91d'),gd(24211)],
 ['병원',im('S20260709b5b59aa55cce4'),gd(21998),gd(27178),gd(12983),im('S20260730c8eb74e7fadc6'),gd(25524)],
 ['숙박·주거',im('S2026100185771b051f88e'),gd(8705),gd(27325)],
 ['네일','https://www.myeongdongnailsalon.kr/en','https://townhouse.co.uk/pages/townhouse-look-book'],
 ['마사지','https://airespaseoul.com/','https://hasta.imweb.me/','https://thethi.co.kr/'],
 ['특강','https://impacter.tpschool.co.kr/']]]]
export const assignments=teams.flatMap(([team,prefix,groups])=>groups.flatMap(([category,...urls])=>urls.map(reference=>({category,reference}))).map((row,i)=>({id:prefix+'-'+String(i+1).padStart(2,'0'),team,...row})))
