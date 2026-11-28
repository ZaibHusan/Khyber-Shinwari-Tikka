import React, { useState } from 'react'

export default function text() {

    const data = fetch('https://jsonplaceholder.typicode.com/posts/1',{
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            name: 'John Doe'        ,
            email: 'T7e2o@example.com'      
        })
    })
    
  return (
    <div>
    </div>
  )
}
