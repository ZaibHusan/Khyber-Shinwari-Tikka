import {
    Route,
    Routes
} from "react-router-dom"
import Home from "../pages/Home/Home"
export default function Approutes() {
  return (
    <Routes>
        <Route path="/" element={<Home />} />
    </Routes>
  )
}
