;; A ring: every node's centre on a circle, the radius growing with the count
;; (240 to 420), each node keeping its size. It asks for the diagram, reads the
;; nodes' ids and sizes, and answers where each one goes; the lines and the
;; words it does not read. The ABI and memory pattern are the same as the app's
;; grid-layout example; the sine and cosine are small polynomials, because
;; WebAssembly has no trigonometry.
(module
  (import "opmio" "api_version" (func $api_version (result i32)))
  (memory (export "memory") 4 64)
  (global $heap (mut i32) (i32.const 4096))
  (global $p (mut i32) (i32.const 0))

  ;; A bump allocator: the host asks for memory in a plugin it has just loaded, so nothing is ever given back.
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

  ;; A postcard varint at $p, which it moves past; the value, as an integer.
  (func $varint (result i64)
    (local $value i64) (local $byte i64) (local $shift i64)
    (loop $more
      (local.set $byte (i64.extend_i32_u (i32.load8_u (global.get $p))))
      (global.set $p (i32.add (global.get $p) (i32.const 1)))
      (local.set $value (i64.or (local.get $value) (i64.shl (i64.and (local.get $byte) (i64.const 127)) (local.get $shift))))
      (local.set $shift (i64.add (local.get $shift) (i64.const 7)))
      (br_if $more (i64.ge_u (local.get $byte) (i64.const 128))))
    (local.get $value))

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

  ;; sin x and cos x on [-π, π], by their Taylor series: plenty for placement.
  (func $sin (param $x f32) (result f32)
    (local $x2 f32) (local $term f32) (local $sum f32)
    (if (f32.gt (local.get $x) (f32.const 3.1415927))
      (then (local.set $x (f32.sub (local.get $x) (f32.const 6.2831855)))))
    (if (f32.lt (local.get $x) (f32.const -3.1415927))
      (then (local.set $x (f32.add (local.get $x) (f32.const 6.2831855)))))
    (local.set $x2 (f32.mul (local.get $x) (local.get $x)))
    (local.set $term (local.get $x))
    (local.set $sum (local.get $x))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.16666667))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.05))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.023809524))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.013888889))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.get $sum))

  (func $cos (param $x f32) (result f32)
    (local $x2 f32) (local $term f32) (local $sum f32)
    (if (f32.gt (local.get $x) (f32.const 3.1415927))
      (then (local.set $x (f32.sub (local.get $x) (f32.const 6.2831855)))))
    (if (f32.lt (local.get $x) (f32.const -3.1415927))
      (then (local.set $x (f32.add (local.get $x) (f32.const 6.2831855)))))
    (local.set $x2 (f32.mul (local.get $x) (local.get $x)))
    (local.set $term (f32.const 1))
    (local.set $sum (f32.const 1))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.5))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.083333336))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.033333335))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.set $term (f32.mul (local.get $term) (f32.mul (local.get $x2) (f32.const -0.017857144))))
    (local.set $sum (f32.add (local.get $sum) (local.get $term)))
    (local.get $sum))

  (func (export "handle") (param $ptr i32) (param $len i32) (result i64)
    (local $kind i32) (local $count i64) (local $i i64) (local $out i32) (local $at i32)
    (local $id i64) (local $text i64) (local $w f32) (local $h f32)
    (local $angle f32) (local $radius f32) (local $cos f32) (local $sin f32)
    (drop (call $api_version))
    (local.set $kind (i32.load8_u (local.get $ptr)))
    ;; A ping — variant 0 — is answered with a pong.
    (if (i32.eqz (local.get $kind))
      (then
        (local.set $out (call $alloc (i32.const 1)))
        (i32.store8 (local.get $out) (i32.const 0))
        (return (i64.or (i64.extend_i32_u (local.get $out)) (i64.shl (i64.const 1) (i64.const 32))))))
    ;; A layout: variant 1, then the diagram — its nodes, then its lines, which are not read.
    (global.set $p (i32.add (local.get $ptr) (i32.const 1)))
    (local.set $count (call $varint))
    ;; A byte for the answer, ten for the count, and twenty-six a placement at the most.
    (local.set $out (call $alloc (i32.add (i32.const 11) (i32.mul (i32.wrap_i64 (local.get $count)) (i32.const 26)))))
    (i32.store8 (local.get $out) (i32.const 1))
    (local.set $at (i32.add (local.get $out) (i32.const 1)))
    (local.set $at (i32.add (local.get $at) (call $write (local.get $at) (local.get $count))))
    ;; A wider ring for more nodes, and a single node in the middle.
    (local.set $radius
      (f32.min
        (f32.const 420)
        (f32.max
          (f32.const 240)
          (f32.mul (f32.convert_i64_u (local.get $count)) (f32.const 38)))))
    (if (i64.le_u (local.get $count) (i64.const 1))
      (then (local.set $radius (f32.const 0))))
    (local.set $i (i64.const 0))
    (loop $each
      (if (i64.lt_u (local.get $i) (local.get $count))
        (then
          (local.set $id (call $varint))
          ;; The rect: x and y are not needed, the node keeps its width and height.
          (local.set $w (f32.load (i32.add (global.get $p) (i32.const 8))))
          (local.set $h (f32.load (i32.add (global.get $p) (i32.const 12))))
          (global.set $p (i32.add (global.get $p) (i32.const 16)))
          (local.set $text (call $varint))
          (global.set $p (i32.add (global.get $p) (i32.wrap_i64 (local.get $text))))
          (local.set $angle
            (f32.div
              (f32.mul (f32.convert_i64_u (local.get $i)) (f32.const 6.2831855))
              (f32.convert_i64_u (local.get $count))))
          (local.set $cos (call $cos (local.get $angle)))
          (local.set $sin (call $sin (local.get $angle)))
          (local.set $at (i32.add (local.get $at) (call $write (local.get $at) (local.get $id))))
          (i32.store
            (i32.add (local.get $at) (i32.const 0))
            (i32.reinterpret_f32
              (f32.sub (f32.mul (local.get $radius) (local.get $cos)) (f32.mul (local.get $w) (f32.const 0.5)))))
          (i32.store
            (i32.add (local.get $at) (i32.const 4))
            (i32.reinterpret_f32
              (f32.sub (f32.mul (local.get $radius) (local.get $sin)) (f32.mul (local.get $h) (f32.const 0.5)))))
          (i32.store (i32.add (local.get $at) (i32.const 8)) (i32.reinterpret_f32 (local.get $w)))
          (i32.store (i32.add (local.get $at) (i32.const 12)) (i32.reinterpret_f32 (local.get $h)))
          (local.set $at (i32.add (local.get $at) (i32.const 16)))
          (local.set $i (i64.add (local.get $i) (i64.const 1)))
          (br $each))))
    (i64.or (i64.extend_i32_u (local.get $out)) (i64.shl (i64.extend_i32_u (i32.sub (local.get $at) (local.get $out))) (i64.const 32))))
)
