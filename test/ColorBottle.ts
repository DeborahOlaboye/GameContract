import {
  time,
  loadFixture,
} from "@nomicfoundation/hardhat-toolbox-viem/network-helpers";
import { expect } from "chai";
import hre from "hardhat";
import { getAddress } from "viem";

describe("ColorBottle", function () {
  async function deployColorBottleFixture() {
    const MAX_DEADLINE = 1200;

    const [owner, player1, player2] = await hre.viem.getWalletClients();

    const ColorBottle = await hre.viem.deployContract("ColorBottle", [BigInt(MAX_DEADLINE)]);

    const publicClient = await hre.viem.getPublicClient();

    return {
      ColorBottle,
      MAX_DEADLINE,
      owner,
      player1,
      player2,
      publicClient,
    };
  }

  describe("Deployment", function () {
    it("Should set the right max deadline", async function () {
      const { ColorBottle, MAX_DEADLINE } = await loadFixture(deployColorBottleFixture);
      
      expect(await ColorBottle.read.MAX_DEADLINE()).to.equal(BigInt(MAX_DEADLINE));
    });

    it("Should have correct URI template", async function () {
      const { ColorBottle } = await loadFixture(deployColorBottleFixture);
      
      expect(await ColorBottle.read.uri([0n])).to.equal("https://api.colorbottlegame.com/metadata/{id}.json");
    });
  });

  describe("Game Management", function () {
    it("Should allow starting a new game", async function () {
      const { ColorBottle, player1, publicClient } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      const game = await ColorBottle.read.games([player1.account.address]);
      expect(Number(game[0])).to.be.greaterThan(0); // startTime
      expect(game[1]).to.be.false; // completed
    });

    it("Should not allow starting multiple games", async function () {
      const { ColorBottle, player1 } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      await expect(
        ColorBottle.write.startGame({ account: player1.account })
      ).to.be.rejectedWith("Game already started");
    });

    it("Should allow completing game within deadline", async function () {
      const { ColorBottle, player1, publicClient } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      
      const hash = await ColorBottle.write.completeGame({ account: player1.account });
      await publicClient.waitForTransactionReceipt({ hash });
      
      // Check if player received GOLD token (token ID 1)
      expect(await ColorBottle.read.balanceOf([player1.account.address, 1n])).to.equal(1n);
      expect(await ColorBottle.read.balanceOf([player1.account.address, 0n])).to.equal(0n);
    });

    it("Should award SILVER for completion after half deadline", async function () {
      const { ColorBottle, player1, publicClient, MAX_DEADLINE } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      
      // Fast forward time to just over half deadline
      await time.increase(MAX_DEADLINE / 2 + 100);
      
      const hash = await ColorBottle.write.completeGame({ account: player1.account });
      await publicClient.waitForTransactionReceipt({ hash });
      
      // Check if player received SILVER token (token ID 0)
      expect(await ColorBottle.read.balanceOf([player1.account.address, 0n])).to.equal(1n);
      expect(await ColorBottle.read.balanceOf([player1.account.address, 1n])).to.equal(0n);
    });

    it("Should reject completion after deadline", async function () {
      const { ColorBottle, player1, MAX_DEADLINE } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      
      // Fast forward time beyond deadline
      await time.increase(MAX_DEADLINE + 1);
      
      await expect(
        ColorBottle.write.completeGame({ account: player1.account })
      ).to.be.rejectedWith("Deadline exceeded");
    });
  });

  describe("Multiple Players", function () {
    it("Should handle multiple players independently", async function () {
      const { ColorBottle, player1, player2 } = await loadFixture(deployColorBottleFixture);
      
      await ColorBottle.write.startGame({ account: player1.account });
      await ColorBottle.write.startGame({ account: player2.account });
      
      const game1 = await ColorBottle.read.games([player1.account.address]);
      const game2 = await ColorBottle.read.games([player2.account.address]);
      
      expect(Number(game1[0])).to.be.greaterThan(0); // startTime
      expect(Number(game2[0])).to.be.greaterThan(0); // startTime
      expect(game1[1]).to.be.false; // completed
      expect(game2[1]).to.be.false; // completed
    });
  });
});
