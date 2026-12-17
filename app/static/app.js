

// login
const $=(id)=> document.getElementById(id)

$("register-trigger").onclick=(e)=>{
    e.preventDefault();
    $("register").hidden=false
    $("login").hidden=true
}
$("login-trigger").onclick=(e)=>{
    e.preventDefault();
    $("register").hidden=true
    $("login").hidden=false

}
//register button click

$("register-btn").addEventListener("click",async(e)=>{
    e.preventDefault();
   const username=$("register-username").value;
   const password=$("register-password").value;

   try{
    if (!username||!password){
        throw new Error("Username or password cant be empty")
    }
   }
   catch(error){
    $("messege").innerText=error.message
    return ;
   } 
    
   
   const payload=JSON.stringify({
                                username:username,
                                password:password
                                    })

   const response= await fetch("/auth/register",
                                {
                                    method:"POST",
                                    headers:{
                                        "Content-Type":"application/json"
                                    },
                                    body:payload
                                }
   );

   const data= await response.json();

   try{

    if(!response.ok){
       const msg= Array.isArray(data.detail) ? 
       data.detail.map(error=>error.msg).join(","):data.detail

    throw new Error(msg)

   }
   console.log(data)
    if(username===data.username){
        $("messege").innerText="Account created plz login"
    }

   }
   catch(error){
        $("messege").innerText=error.message
   }

})


//login

$("login-btn").addEventListener("click",async(e)=>{
    e.preventDefault();
     const username=$("login-username").value;
   const password=$("login-password").value;
    try{
    if (!username||!password){
        throw new Error("Username or password cant be empty")
    }
   }
   catch(error){
    $("messege").innerText=error.message
    return ;
   } 
    
   const payload=JSON.stringify({
                                username:username,
                                password:password
                                    })

   const response= await fetch("/auth/login",
                                {
                                    method:"POST",
                                    headers:{
                                        "Content-Type":"application/json"
                                    },
                                    body:payload
                                }
   );

   const data= await response.json();
   try{

    if(!response.ok){
       const msg= Array.isArray(data.detail) ? 
       data.detail.map(error=>error.msg).join(","):data.detail

    throw new Error(msg)

   }
   console.log(data)
     

   }
   catch(error){
        $("messege").innerText=error.message
        return;
   }
    sessionStorage.setItem("token", data.token);
    sessionStorage.setItem("username", data.username);
   $("login").hidden=true
   $("lobby").hidden=false
   $("lobby_h2").innerText=`Hi ${sessionStorage.getItem("username")}`

   




})





//creat button

$("create-btn").addEventListener("click",async (e)=>{
    const token=sessionStorage.getItem("token")
    const response= await fetch("/games",
                                {
                                    method:"POST",
                                    headers:{
                                        "Content-Type":"application/json",
                                         "Authorization":  `Bearer ${token}`
                                    },
                                     
                                }
   );

   const data= await response.json();
   if (response.ok){
    localStorage.setItem("game",JSON.stringify(data))
    console.log(data)
    $("lobby_h2").innerHTML=`Game Code ${data.code}`
    $("cre_join_div").hidden=true
    

   }

})

// \\join Game 

$("join-btn").addEventListener("click",async (e)=>{
     $("cre_join_div").hidden=true
     $("join_game").hidden=false
})