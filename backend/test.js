import express from 'express';
import {createServer } from 'node:http';
import {WebSocketServer } from 'ws';

const app = express();
const server = createServer(app);
const wws = new WebSocketServer({server});


app.get('/',(req,res)=>{
    res.send('Hello World')
})

app.listen(3000,()=>{(
console.log('Server is running on port 3000')
)})