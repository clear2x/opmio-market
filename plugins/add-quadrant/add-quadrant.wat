;; add-quadrant: on a Ping (the app invokes its one command), asks the host
;; through `opmio.request` to add a 2x2 priority quadrant, ignores the answer,
;; and answers the call with a Pong.
;;
;; Only the two imports API 2 allows: `opmio.api_version` and `opmio.request`.
;; It never reads a file or the network.
;;
;; The request is a postcard-encoded `Request::AddNodes`:
;;   Request tag 2 (AddNodes)
;;   AddNodesRequest { nodes: Vec<NewNode> } — varint count, then each node
;;   NewNode { key, text, rect, shape, fill, stroke }
;; A string is a varint byte length then UTF-8 bytes; a float is little-endian
;; f32; an Option is 0 (None) or 1 (Some). Shape variant 1 is
;; RoundedRectangle { radius }; Color is r, g, b, a and Stroke is color, width.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (import "opmio" "request" (func $request (param i32 i32) (result i64)))

  (memory (export "memory") 2 64)
  (global $heap (mut i32) (i32.const 4096))

  ;; Node keys, one slot each.
  (data (i32.const 64) "title")
  (data (i32.const 96) "top-left")
  (data (i32.const 128) "top-right")
  (data (i32.const 160) "bottom-left")
  (data (i32.const 192) "bottom-right")
  ;; Node texts; the four cards put their action on a second line.
  (data (i32.const 256) "四象限 · 重要 × 紧急")
  (data (i32.const 320) "重要且紧急\n立即处理")
  (data (i32.const 384) "重要不紧急\n计划推进")
  (data (i32.const 448) "紧急不重要\n授权处理")
  (data (i32.const 512) "不重要不紧急\n稍后再看")

  ;; A bump allocator: the host asks for memory in a plugin it has just loaded,
  ;; so nothing is ever given back.
  (func $alloc (export "alloc") (param $len i32) (result i32)
    (local $ptr i32) (local $need i32) (local $pages i32)
    (local.set $ptr (global.get $heap))
    (local.set $need (i32.and (i32.add (i32.add (local.get $ptr) (local.get $len)) (i32.const 15)) (i32.const -16)))
    (if (i32.gt_u (local.get $need) (i32.shl (memory.size) (i32.const 16)))
      (then
        (local.set $pages (i32.div_u (i32.add (i32.sub (local.get $need) (i32.shl (memory.size) (i32.const 16))) (i32.const 65535)) (i32.const 65536)))
        (drop (memory.grow (local.get $pages)))))
    (global.set $heap (local.get $need))
    (local.get $ptr))

  (func (export "free") (param i32 i32))

  ;; A postcard varint, written at $out; how many bytes it took.
  (func $write (param $out i32) (param $value i64) (result i32)
    (local $at i32) (local $byte i32)
    (local.set $at (local.get $out))
    (loop $more
      (local.set $byte (i32.wrap_i64 (i64.and (local.get $value) (i64.const 127))))
      (local.set $value (i64.shr_u (local.get $value) (i64.const 7)))
      (if (i64.ne (local.get $value) (i64.const 0))
        (then
          (i32.store8 (local.get $at) (i32.or (local.get $byte) (i32.const 128)))
          (local.set $at (i32.add (local.get $at) (i32.const 1)))
          (br $more))
        (else
          (i32.store8 (local.get $at) (local.get $byte))
          (local.set $at (i32.add (local.get $at) (i32.const 1))))))
    (i32.sub (local.get $at) (local.get $out)))

  ;; Writes a String field: varint length, then its UTF-8 bytes.
  (func $string (param $out i32) (param $from i32) (param $len i32) (result i32)
    (local $at i32)
    (local.set $at (i32.add (local.get $out) (call $write (local.get $out) (i64.extend_i32_u (local.get $len)))))
    (memory.copy (local.get $at) (local.get $from) (local.get $len))
    (i32.add (local.get $at) (local.get $len)))

  ;; Writes one little-endian f32 field.
  (func $float (param $out i32) (param $value f32) (result i32)
    (i32.store (local.get $out) (i32.reinterpret_f32 (local.get $value)))
    (i32.add (local.get $out) (i32.const 4)))

  ;; Writes one NewNode { key, text, rect, shape, fill, stroke } and returns
  ;; where the next one goes. Every node here is a RoundedRectangle with an
  ;; opaque fill and a stroke, so shape, fill and stroke are all Some.
  (func $node
    (param $out i32)
    (param $key i32) (param $key_len i32)
    (param $text i32) (param $text_len i32)
    (param $x f32) (param $y f32) (param $w f32) (param $h f32)
    (param $radius f32)
    (param $fill_r f32) (param $fill_g f32) (param $fill_b f32)
    (param $stroke_r f32) (param $stroke_g f32) (param $stroke_b f32)
    (param $stroke_w f32)
    (result i32)
    (local $at i32)
    ;; key: String.
    (local.set $at (call $string (local.get $out) (local.get $key) (local.get $key_len)))
    ;; text: String.
    (local.set $at (call $string (local.get $at) (local.get $text) (local.get $text_len)))
    ;; rect: Rect { x, y, w, h }, four f32.
    (local.set $at (call $float (local.get $at) (local.get $x)))
    (local.set $at (call $float (local.get $at) (local.get $y)))
    (local.set $at (call $float (local.get $at) (local.get $w)))
    (local.set $at (call $float (local.get $at) (local.get $h)))
    ;; shape: Some(RoundedRectangle { radius }) — option tag 1, Shape tag 1, radius.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $radius)))
    ;; fill: Some(Color { r, g, b, a }) — option tag 1, three channels, alpha 1.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $fill_r)))
    (local.set $at (call $float (local.get $at) (local.get $fill_g)))
    (local.set $at (call $float (local.get $at) (local.get $fill_b)))
    (local.set $at (call $float (local.get $at) (f32.const 1)))
    ;; stroke: Some(Stroke { color, width }) — option tag 1, Color rgba, width.
    (i32.store8 (local.get $at) (i32.const 1))
    (local.set $at (i32.add (local.get $at) (i32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_r)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_g)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_b)))
    (local.set $at (call $float (local.get $at) (f32.const 1)))
    (local.set $at (call $float (local.get $at) (local.get $stroke_w)))
    (local.get $at))

  (func (export "handle") (param i32 i32) (result i64)
    (local $out i32) (local $at i32) (local $answer i32)
    (drop (call $api_version))
    ;; Room for Request::AddNodes with five nodes.
    (local.set $out (call $alloc (i32.const 2048)))
    ;; Request::AddNodes — variant tag 2.
    (i32.store8 (local.get $out) (i32.const 2))
    ;; AddNodesRequest.nodes: Vec<NewNode> — varint count 5.
    (i32.store8 (i32.add (local.get $out) (i32.const 1)) (i32.const 5))
    (local.set $at (i32.add (local.get $out) (i32.const 2)))
    ;; 1) Title strip at (-250, -220, 230, 46): soft warm fill, deep brown stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 64) (i32.const 5)          ;; key "title"
      (i32.const 256) (i32.const 29)        ;; text "四象限 · 重要 × 紧急"
      (f32.const -250) (f32.const -220) (f32.const 230) (f32.const 46)
      (f32.const 23)
      (f32.const 0.9607843) (f32.const 0.90588236) (f32.const 0.8235294)   ;; fill #f5e7d2
      (f32.const 0.41960785) (f32.const 0.25882354) (f32.const 0.14901961) ;; stroke #6b4226
      (f32.const 1.5)))
    ;; 2) Top-left, important and urgent: soft red fill, deep red stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 96) (i32.const 8)          ;; key "top-left"
      (i32.const 320) (i32.const 28)        ;; text "重要且紧急\n立即处理"
      (f32.const -250) (f32.const -150) (f32.const 230) (f32.const 160)
      (f32.const 18)
      (f32.const 0.9764706) (f32.const 0.8509804) (f32.const 0.83137256)  ;; fill #f9d9d4
      (f32.const 0.60784316) (f32.const 0.17254902) (f32.const 0.17254902) ;; stroke #9b2c2c
      (f32.const 1.5)))
    ;; 3) Top-right, important not urgent: soft blue fill, deep blue stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 128) (i32.const 9)         ;; key "top-right"
      (i32.const 384) (i32.const 28)        ;; text "重要不紧急\n计划推进"
      (f32.const 10) (f32.const -150) (f32.const 230) (f32.const 160)
      (f32.const 18)
      (f32.const 0.8509804) (f32.const 0.9098039) (f32.const 0.96862745)  ;; fill #d9e8f7
      (f32.const 0.12156863) (f32.const 0.30588236) (f32.const 0.4745098)  ;; stroke #1f4e79
      (f32.const 1.5)))
    ;; 4) Bottom-left, urgent not important: soft amber fill, deep amber stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 160) (i32.const 11)        ;; key "bottom-left"
      (i32.const 448) (i32.const 28)        ;; text "紧急不重要\n授权处理"
      (f32.const -250) (f32.const 40) (f32.const 230) (f32.const 160)
      (f32.const 18)
      (f32.const 0.9843137) (f32.const 0.9098039) (f32.const 0.7411765)   ;; fill #fbe8bd
      (f32.const 0.6039216) (f32.const 0.38431373) (f32.const 0.07058824)  ;; stroke #9a6212
      (f32.const 1.5)))
    ;; 5) Bottom-right, neither: soft green-grey fill, deep matching stroke.
    (local.set $at (call $node (local.get $at)
      (i32.const 192) (i32.const 12)        ;; key "bottom-right"
      (i32.const 512) (i32.const 31)        ;; text "不重要不紧急\n稍后再看"
      (f32.const 10) (f32.const 40) (f32.const 230) (f32.const 160)
      (f32.const 18)
      (f32.const 0.8745098) (f32.const 0.9254902) (f32.const 0.8901961)   ;; fill #dfece3
      (f32.const 0.20784314) (f32.const 0.38431373) (f32.const 0.2901961)  ;; stroke #35624a
      (f32.const 1.5)))
    ;; Ask the host to add the five nodes. The answer is ignored: the board is
    ;; the point, and the host applies it as one undoable step.
    (drop (call $request (local.get $out) (i32.sub (local.get $at) (local.get $out))))
    ;; Answer the call with Pong: Response tag 0, one byte.
    (local.set $answer (call $alloc (i32.const 1)))
    (i32.store8 (local.get $answer) (i32.const 0))
    (i64.or (i64.extend_i32_u (local.get $answer)) (i64.shl (i64.const 1) (i64.const 32))))
)
