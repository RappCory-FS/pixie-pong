//
if (typeof PIXI === "undefined") {
  window.PIXI = {
    Application: class {
      constructor() {
        this.canvas = document.createElement("canvas");
        this.ctx = this.canvas.getContext("2d");
        this.screen = { width: 800, height: 600 };
        this.stage = {
          children: [],
          addChild: (c) => this.stage.children.push(c),
        };
        this.ticker = {
          callbacks: [],
          add: (fn) => this.ticker.callbacks.push(fn),
          remove: (fn) => {
            this.ticker.callbacks = this.ticker.callbacks.filter(
              (c) => c !== fn,
            );
          },
        };
      }
      async init(options) {
        this.canvas.width = options.width || 800;
        this.canvas.height = options.height || 600;
        this.screen.width = this.canvas.width;
        this.screen.height = this.canvas.height;
        this.bgColor = options.backgroundColor || 0x0000ff;

        const render = () => {
          this.ctx.fillStyle = "#" + this.bgColor.toString(16).padStart(6, "0");
          this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

          this.stage.children.forEach((child) => child.render(this.ctx));
          this.ticker.callbacks.forEach((cb) => cb({}));
          requestAnimationFrame(render);
        };
        requestAnimationFrame(render);
      }
    },
    Graphics: class {
      constructor() {
        this.x = 0;
        this.y = 0;
        this.commands = [];
      }
      rect(x, y, w, h) {
        this.commands.push({ type: "rect", x, y, w, h });
        return this;
      }
      circle(x, y, r) {
        this.commands.push({ type: "circle", x, y, r });
        return this;
      }
      fill(color) {
        this.color = color;
        return this;
      }
      clear() {
        this.commands = [];
        return this;
      }
      render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle =
          "#" +
          (this.color !== undefined
            ? this.color.toString(16).padStart(6, "0")
            : "ffffff");
        ctx.beginPath();
        this.commands.forEach((cmd) => {
          if (cmd.type === "rect") ctx.rect(cmd.x, cmd.y, cmd.w, cmd.h);
          if (cmd.type === "circle")
            ctx.arc(cmd.x, cmd.y, cmd.r, 0, Math.PI * 2);
        });
        ctx.fill();
        ctx.restore();
      }
    },
  };
}

(async () => {
  const app = new PIXI.Application();
  await app.init({
    width: 800,
    height: 600,
    backgroundColor: 0x0000ff,
  });

  document.body.appendChild(app.canvas);

  const hitBorders = new Set();
  const initialColor = 0xff0000; //
  const hitColor = 0xffff00; //
  const borderThickness = 10;

  function createBorder(x, y, width, height) {
    const graphics = new PIXI.Graphics();
    graphics.rect(0, 0, width, height);
    graphics.fill(initialColor);
    graphics.x = x;
    graphics.y = y;
    app.stage.addChild(graphics);
    return graphics;
  }

  const borders = {
    top: createBorder(0, 0, app.screen.width, borderThickness),
    bottom: createBorder(
      0,
      app.screen.height - borderThickness,
      app.screen.width,
      borderThickness,
    ),
    left: createBorder(0, 0, borderThickness, app.screen.height),
    right: createBorder(
      app.screen.width - borderThickness,
      0,
      borderThickness,
      app.screen.height,
    ),
  };

  function changeBorderColor(borderKey) {
    const border = borders[borderKey];
    border.clear();
    const width =
      borderKey === "top" || borderKey === "bottom"
        ? app.screen.width
        : borderThickness;
    const height =
      borderKey === "left" || borderKey === "right"
        ? app.screen.height
        : borderThickness;
    border.rect(0, 0, width, height);
    border.fill(hitColor);
  }

  const circle = new PIXI.Graphics();
  const radius = 20;
  circle.circle(0, 0, radius);
  circle.fill(0xffffff);
  circle.x = app.screen.width / 2;
  circle.y = app.screen.height / 2;
  app.stage.addChild(circle);

  let dx = 5;
  let dy = 4;

  const gameCompletionPromise = new Promise((resolve) => {
    const gameLoop = () => {
      circle.x += dx;
      circle.y += dy;

      if (circle.x - radius <= borderThickness) {
        circle.x = borderThickness + radius;
        dx *= -1;
        handleBorderHit("left");
      } else if (circle.x + radius >= app.screen.width - borderThickness) {
        circle.x = app.screen.width - borderThickness - radius;
        dx *= -1;
        handleBorderHit("right");
      }

      if (circle.y - radius <= borderThickness) {
        circle.y = borderThickness + radius;
        dy *= -1;
        handleBorderHit("top");
      } else if (circle.y + radius >= app.screen.height - borderThickness) {
        circle.y = app.screen.height - borderThickness - radius;
        dy *= -1;
        handleBorderHit("bottom");
      }
    };

    function handleBorderHit(borderKey) {
      if (!hitBorders.has(borderKey)) {
        hitBorders.add(borderKey);
        changeBorderColor(borderKey);

        if (hitBorders.size === 4) {
          app.ticker.remove(gameLoop);
          resolve("Application Completed Successfully!");
        }
      }
    }

    app.ticker.add(gameLoop);
  });

  gameCompletionPromise.then((message) => {
    setTimeout(() => alert(message), 100);
  });
})();
