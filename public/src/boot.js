if(cloudMode){
 $('#app').innerHTML=region('tiny',wrap('opening',face+'<span class=spinner aria-hidden=true></span>'+title('A little space for maths','Opening your study space…')))
 if(typeof noriCloud==='undefined')show('cloudError')
 else noriCloud.start().catch(error=>{show('cloudError');notice(error.message)})
}else show('signin')
