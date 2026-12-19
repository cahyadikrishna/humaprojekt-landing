import Vision
import AppKit
let u=URL(fileURLWithPath:CommandLine.arguments[1])
let r=VNGeneratePersonSegmentationRequest();r.qualityLevel = .accurate;r.outputPixelFormat=kCVPixelFormatType_OneComponent8
try VNImageRequestHandler(url:u).perform([r])
let ci=CIImage(cvPixelBuffer:r.results![0].pixelBuffer)
let rep=NSBitmapImageRep(ciImage:ci)
try rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[2]))
