with open('node_modules/cubejs/lib/cube.js', 'r', encoding='utf-8') as f:
    cube_content = f.read()

with open('node_modules/cubejs/lib/solve.js', 'r', encoding='utf-8') as f:
    solve_content = f.read()

# Let's inspect cube_content ending and solve_content beginning
# cube_content ends with:
#   if (typeof module !== "undefined" && module !== null) {
#     module.exports = Cube;
#   } else {
#     this.Cube = Cube;
#   }
# }).call(this);

# solve_content begins with:
# (function() { ... Cube = this.Cube || require('./cube'); ...

# We can define a clean module:
# var Cube;
# inside an IIFE that passes globalThis:
# const Cube = (function(root) {
#   ...
#   return Cube;
# })(typeof globalThis !== 'undefined' ? globalThis : this);
# export default Cube;

# Even simpler:
content = """// Vendored and modernized Kociemba 3x3 solver for ESM / Vite
const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this || {});

let Cube;

(function() {
""" + cube_content[cube_content.find('{') + 1 : cube_content.rfind('}')] + """
  root.Cube = Cube;
}).call(root);

(function() {
""" + solve_content[solve_content.find('{') + 1 : solve_content.rfind('}')] + """
}).call(root);

export default root.Cube;
"""

# Replace 'Cube = this.Cube || require(\'./cube\');' with 'Cube = root.Cube;'
content = content.replace("Cube = this.Cube || require('./cube');", "Cube = root.Cube;")

with open('src/solvers/kociemba.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Vendored src/solvers/kociemba.js successfully.")
