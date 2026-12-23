package life;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.*;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import jakarta.persistence.*;
import jakarta.servlet.http.*;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import com.fasterxml.jackson.databind.*;

@Entity class Account {
 @Id String email;
 String name,phone,hash,house;
 @Column(columnDefinition="LONGTEXT") String payload;
 long revision; @Version long version;
}
@Entity class Household {
 @Id String code;
 @Column(columnDefinition="LONGTEXT") String payload="{\"items\":[]}";
 long revision; @Version long version;
}
@RestController
@RequestMapping("/api")
@SpringBootApplication(exclude=UserDetailsServiceAutoConfiguration.class)
@Transactional
public class LifeSync {
 public static void main(String[] args){SpringApplication.run(LifeSync.class,args);}
 @PersistenceContext EntityManager db;
 final ObjectMapper mapper=new ObjectMapper();
 final BCryptPasswordEncoder bcrypt=new BCryptPasswordEncoder(12);
 @Bean SecurityFilterChain chain(HttpSecurity http)throws Exception{
  return http.csrf(c->c.ignoringRequestMatchers("/api/**")).authorizeHttpRequests(c->c.anyRequest().permitAll()).build();
 }
 @ModelAttribute void check(HttpServletRequest r){
  if(r.getMethod().equals("POST")&&(!"application/json".equals(r.getContentType())||"cross-site".equals(r.getHeader("Sec-Fetch-Site"))))throw new ResponseStatusException(HttpStatus.FORBIDDEN);
 }
 Account current(HttpSession s){
  String email=(String)s.getAttribute("account");
  if(email==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  return db.find(Account.class,email);
 }
 @PostMapping({"/login","/register"})
 public boolean auth(@RequestBody JsonNode body,HttpServletRequest req){
  String email=body.path("email").asText().strip().toLowerCase(Locale.ROOT),pw=body.path("password").asText();
  Account a=db.find(Account.class,email);
  if(req.getRequestURI().endsWith("/register")){
   if(a!=null||pw.length()<8||pw.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72||!email.contains("@")||body.path("name").asText().isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
   a=new Account();a.email=email;a.name=body.get("name").asText();a.phone=body.path("phone").asText();a.hash=bcrypt.encode(pw);db.persist(a);
  }else if(a==null||!bcrypt.matches(pw,a.hash))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  req.getSession().invalidate();req.getSession(true).setAttribute("account",email);return true;
 }
 @PostMapping("/logout") public boolean logout(HttpSession s){s.invalidate();return true;}
 @GetMapping("/me") public Object me(HttpSession s)throws Exception{
  if(s.getAttribute("account")==null)return Map.of();
  Account a=current(s);
  Map<String,Object> out=new HashMap<>();out.put("email",a.email);out.put("name",a.name);out.put("revision",a.revision);
  if(a.payload!=null)out.put("state",mapper.readTree(a.payload));
  if(a.house!=null){
   Household h=db.find(Household.class,a.house);
   out.put("group",Map.of("code",h.code,"revision",h.revision,"data",mapper.readTree(h.payload),"members",db.createQuery("select a.name from Account a where a.house=:h",String.class).setParameter("h",h.code).getResultList()));
  }
  return out;
 }
 @PostMapping("/house") public boolean house(HttpSession s,@RequestBody JsonNode b){
  Account a=current(s);String code=b.path("code").asText().strip();
  if(a.house!=null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  if(code.isEmpty()){Household h=new Household();h.code=UUID.randomUUID().toString();db.persist(h);code=h.code;}
  else if(db.find(Household.class,code)==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  a.house=code;return true;
 }
 String validate(JsonNode n){
  if(!n.path("items").isArray()||n.toString().length()>2000000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  for(JsonNode x:n.get("items")){
   if(!x.path("id").asText().matches("[a-f0-9-]{36}")||!x.path("cat").asText().matches("[a-zA-Z]+")||!x.path("icon").asText().matches("[a-z-]*")||!x.path("t").asText().matches("[0-9:]*")||!x.path("duration").asText().matches("[0-9]+")||!x.path("date").asText().matches("[0-9-]+"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  }return n.toString();
 }
 @PostMapping("/save") public boolean save(@RequestBody JsonNode b,HttpSession s){
  Account a=current(s);
  if(a.revision!=b.path("revision").asLong())throw new ResponseStatusException(HttpStatus.CONFLICT);
  a.payload=validate(b.path("state"));a.revision++;
  if(a.house!=null){
   Household h=db.find(Household.class,a.house);
   if(h.revision!=b.path("groupRevision").asLong())throw new ResponseStatusException(HttpStatus.CONFLICT);
   h.payload=validate(b.path("shared"));h.revision++;
  }return true;
 }
 int minutes(String t){return java.time.LocalTime.parse(t).toSecondOfDay()/60;}
 int priority(JsonNode t){
  int level=switch(t.path("priority").asText()){case "Urgent"->3;case "High"->2;case "Medium"->1;default->0;};
  return 30+level*10+(level==3?20:5)+Math.min(15,5*t.path("delays").asInt());
 }
 int free(boolean[] occupied,int from,int end,int length){
  int run=0;
  for(int m=from;m<end;m++){
   run=occupied[m]?0:run+1;
   if(run==length)return m-length+1;
  }
  return -1;
 }
 @PostMapping("/plan") public List<JsonNode> plan(HttpSession s,@RequestBody JsonNode request){
  current(s);
  int start=minutes(request.get("start").asText()),end=minutes(request.get("end").asText());
  boolean[] occupied=new boolean[1440];
  for(JsonNode b:request.get("blocks")){
   int m=minutes(b.get("t").asText());
   Arrays.fill(occupied,m,Math.min(1440,m+b.get("duration").asInt()),true);
  }
  List<JsonNode> tasks=new ArrayList<>();
  request.get("tasks").forEach(tasks::add);
  tasks.sort(Comparator.comparingInt(this::priority).reversed());
  for(JsonNode task:tasks){
   String preferred=task.path("t").asText();
   int length=task.get("duration").asInt();
   int m=free(occupied,preferred.isEmpty()?start:Math.max(start,minutes(preferred)),end,length);
   if(m<0)m=free(occupied,start,end,length);
   if(m>=0)Arrays.fill(occupied,m,m+length,true);
   ((com.fasterxml.jackson.databind.node.ObjectNode)task).put("t",m<0?"":java.time.LocalTime.ofSecondOfDay(m*60).toString());
  }
  return tasks;
 }
}
