import React, { useState } from 'react'
import "./Test.css"
export default function Test() {
  const [message, setMessage] = useState("Hello, World!") 


  return (
    <div>
      <h1>Chating app where users can chat in real-time</h1>
       
       <form action="">
         <input type="text"  placeholder="Type your message..." />
         <button type="submit">Send</button>
       </form>

    </div>
  )
}
